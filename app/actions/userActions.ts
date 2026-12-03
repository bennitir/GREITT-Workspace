"use server";
import { previewRlsEnabled } from "@/lib/core/preview-runtime";

import crypto from "crypto";
import bcrypt from "bcryptjs";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { getEffectiveUser } from "@/lib/core/access-control";
import { READ_ONLY_BOOKKEEPING_CAPABILITIES } from "@/lib/core/bookkeeping-access-policy";
import { sendTemporaryPasswordEmail } from "@/lib/email";
import { getSingleMobileCompanyIdForUser } from "@/lib/core/mobile-company";

async function requireEffectiveAdmin() {
  const user = await getEffectiveUser();

  if (!user || !user.isActive || user.role !== "ADMIN") {
    throw new Error("Þú hefur ekki heimild til þessarar aðgerðar.");
  }

  return user;
}

async function requireRealAdminSession() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("sessionToken")?.value;

  if (!sessionToken) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  const session = await prisma.session.findUnique({
    where: { token: sessionToken },
    include: { user: true },
  });

  if (
    !session ||
    session.expiresAt <= new Date() ||
    !session.user.isActive ||
    session.user.role !== "ADMIN"
  ) {
    throw new Error("Aðeins ADMIN hefur heimild til þessarar aðgerðar.");
  }

  return session.user;
}

function createTemporaryPassword() {
  return crypto.randomBytes(12).toString("base64url");
}

export async function createUser(formData: FormData) {
  await requireEffectiveAdmin();

  const name = String(formData.get("name") || "").trim();

  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();

  const role = String(formData.get("role") || "CLIENT");

  if (!name) {
    throw new Error("Nafn vantar.");
  }

  if (!email) {
    throw new Error("Netfang vantar.");
  }

  const allowedRoles = ["ADMIN", "BOOKKEEPER", "CLIENT"];

  if (!allowedRoles.includes(role)) {
    throw new Error("Ógilt hlutverk.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("Notandi með þetta netfang er þegar skráður.");
  }

  const temporaryPassword = createTemporaryPassword();

  const passwordHash = await bcrypt.hash(
    temporaryPassword,
    12
  );

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
      isActive: true,
      mustChangePassword: true,
    },
  });

  try {
    await sendTemporaryPasswordEmail({
      name,
      email,
      temporaryPassword,
    });
  } catch (error) {
    // Ef aðgangspósturinn kemst ekki af stað fjarlægjum við
    // nýja notandann svo ekki verði til hálfkláraður aðgangur.
    await prisma.user.delete({
      where: { id: user.id },
    });

    throw error;
  }

  revalidatePath("/stjornbord");
  redirect("/stjornbord");
}

export async function updateUserEmailAndResendAccess(formData: FormData) {
  await requireEffectiveAdmin();

  const userId = Number(formData.get("userId"));

  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();

  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error("Ógilt notandaauðkenni.");
  }

  if (!email) {
    throw new Error("Netfang vantar.");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error("Notandi fannst ekki.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser && existingUser.id !== userId) {
    throw new Error("Notandi með þetta netfang er þegar skráður.");
  }

  const temporaryPassword = createTemporaryPassword();

  const passwordHash = await bcrypt.hash(
    temporaryPassword,
    12
  );

  await prisma.user.update({
    where: { id: userId },
    data: {
      email,
      passwordHash,
      mustChangePassword: true,
    },
  });

  await sendTemporaryPasswordEmail({
    name: user.name,
    email,
    temporaryPassword,
  });

  revalidatePath("/stjornbord");
}

export async function setUserActive(
  id: number,
  isActive: boolean
) {
  await requireEffectiveAdmin();

  const user = await prisma.user.findUnique({
    where: { id },
  });

  if (!user) {
    throw new Error("Notandi fannst ekki.");
  }

  await prisma.user.update({
    where: { id },
    data: { isActive },
  });

  // Ef notandi er gerður óvirkur lokum við öllum
  // virkum innskráningum hans.
  if (!isActive) {
    await prisma.session.deleteMany({
      where: { userId: id },
    });
  }

  revalidatePath("/stjornbord");
}

export async function addUserCompany(
  userId: number,
  companyId: number,
  accessRole: string = "MANAGER",
  emailNotificationsEnabled: boolean = false
) {
  await requireEffectiveAdmin();

  const allowedAccessRoles = [
    "OWNER",
    "MANAGER",
    "BOOKKEEPER",
    "VIEWER",
  ];

  if (!allowedAccessRoles.includes(accessRole)) {
    throw new Error("Ógilt aðgangshlutverk.");
  }

  const [user, company] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        isActive: true,
      },
    }),

    prisma.company.findUnique({
      where: { id: companyId },
      select: {
        id: true,
        isActive: true,
      },
    }),
  ]);

  if (!user || !user.isActive) {
    throw new Error(
      "Notandi fannst ekki eða er óvirkur."
    );
  }

  if (!company || !company.isActive) {
    throw new Error(
      "Fyrirtæki fannst ekki eða er óvirkt."
    );
  }

  const viewerBookkeepingReset =
    accessRole === "VIEWER" ? READ_ONLY_BOOKKEEPING_CAPABILITIES : {};

  await prisma.userCompany.upsert({
    where: {
      userId_companyId: {
        userId,
        companyId,
      },
    },

    update: {
      isActive: true,
      accessRole,
      emailNotificationsEnabled,
      ...viewerBookkeepingReset,
    },

    create: {
      userId,
      companyId,
      isActive: true,
      accessRole,
      emailNotificationsEnabled,
      ...viewerBookkeepingReset,
    },
  });

  revalidatePath("/stjornbord");
  revalidatePath(`/stjornbord/fyrirtaeki/${companyId}`);
}

export async function setUserCompanyRole(
  userId: number,
  companyId: number,
  accessRole: string,
  emailNotificationsEnabled?: boolean
) {
  await requireEffectiveAdmin();

  const allowedAccessRoles = [
    "OWNER",
    "MANAGER",
    "BOOKKEEPER",
    "VIEWER",
  ];

  if (!allowedAccessRoles.includes(accessRole)) {
    throw new Error("Ógilt aðgangshlutverk.");
  }

  const link = await prisma.userCompany.findUnique({
    where: {
      userId_companyId: {
        userId,
        companyId,
      },
    },
  });

  if (!link || !link.isActive) {
    throw new Error(
      "Virk tenging notanda við fyrirtæki fannst ekki."
    );
  }

  const viewerBookkeepingReset =
    accessRole === "VIEWER" ? READ_ONLY_BOOKKEEPING_CAPABILITIES : {};

  await prisma.userCompany.update({
    where: {
      userId_companyId: {
        userId,
        companyId,
      },
    },

    data: {
      accessRole,
      ...viewerBookkeepingReset,
      ...(emailNotificationsEnabled === undefined
        ? {}
        : { emailNotificationsEnabled }),
    },
  });

  revalidatePath("/stjornbord");
  revalidatePath(`/stjornbord/fyrirtaeki/${companyId}`);
}

export async function removeUserCompany(
  userId: number,
  companyId: number
) {
  await requireEffectiveAdmin();

  const link = await prisma.userCompany.findUnique({
    where: {
      userId_companyId: {
        userId,
        companyId,
      },
    },
  });

  if (!link) {
    throw new Error(
      "Tenging notanda við fyrirtæki fannst ekki."
    );
  }

  await prisma.userCompany.update({
    where: {
      userId_companyId: {
        userId,
        companyId,
      },
    },

    data: {
      isActive: false,
    },
  });

  revalidatePath("/stjornbord");
}

export async function setActiveUser(userId: number) {
  // Þetta verður viljandi að skoða raunverulega
  // innskráða ADMIN-notandann en ekki effective user.
  await requireRealAdminSession();

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error("Notandi fannst ekki.");
  }

  if (!user.isActive) {
    redirect("/stjornbord?error=inactive-user");
  }

  const cookieStore = await cookies();

  cookieStore.set(
    "activeUserId",
    String(userId),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure:
        process.env.NODE_ENV === "production",
    }
  );

  // Fyrirtæki sem ADMIN var áður með virkt má ekki
  // fylgja yfir þegar prófað er sem annar notandi.
  cookieStore.delete("activeCompanyId");

  revalidatePath("/");
  revalidatePath("/fyrirtaeki");
  revalidatePath("/stjornbord");

  redirect("/");
}

export async function clearActiveUser() {
  // Raunverulegur ADMIN þarf að mega hætta
  // impersonation þó effective user sé CLIENT.
  await requireRealAdminSession();

  const cookieStore = await cookies();

  cookieStore.delete("activeUserId");
  cookieStore.delete("activeCompanyId");

  revalidatePath("/");
  revalidatePath("/fyrirtaeki");
  revalidatePath("/stjornbord");

  redirect("/fyrirtaeki");
}

export async function searchCompaniesForUser(
  userId: number,
  query: string
) {
  await requireEffectiveAdmin();

  const search = query.trim();

  if (search.length < 2) {
    return [];
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },

    select: {
      id: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return [];
  }

  const currentLinks =
    await prisma.userCompany.findMany({
      where: {
        userId,
        isActive: true,
      },

      select: {
        companyId: true,
      },
    });

  const connectedCompanyIds =
    currentLinks.map(
      (link) => link.companyId
    );

  const companies =
    await prisma.company.findMany({
      where: {
        isActive: true,

        id: {
          notIn: connectedCompanyIds,
        },

        OR: [
          {
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            kennitala: {
              contains: search,
            },
          },
        ],
      },

      orderBy: {
        name: "asc",
      },

      take: 10,

      select: {
        id: true,
        name: true,
        kennitala: true,
      },
    });

  return companies;
}

export async function loginUser(
  formData: FormData
) {
  const cookieStore = await cookies();

  const email = String(
    formData.get("email") || ""
  )
    .trim()
    .toLowerCase();

  const requestedNext = String(formData.get("next") ?? "");
  const rememberedDestination =
    cookieStore.get("loginDestination")?.value;

  const next =
    requestedNext.startsWith("/mobile") ||
    rememberedDestination === "/mobile"
      ? "/mobile"
      : "";

  const password = String(
    formData.get("password") || ""
  );

  const loginPath = next
    ? `/innskraning?next=${encodeURIComponent(next)}`
    : "/innskraning";

  function redirectWithError(
    error: "missing" | "invalid" | "inactive"
  ): never {
    const separator = loginPath.includes("?")
      ? "&"
      : "?";

    redirect(
      `${loginPath}${separator}error=${error}`
    );
  }

  if (!email || !password) {
    redirectWithError("missing");
  }

  if (previewRlsEnabled()) {
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const actors = await prisma.$queryRaw<Array<{ userId: number; companyId: number }>>`
      SELECT * FROM public.gloggt_preview_login(${email}, ${password}, ${token}, ${expiresAt}::timestamptz)`;
    if (actors.length !== 1) redirectWithError("invalid");
    const options = { httpOnly: true, sameSite: "lax" as const, path: "/", secure: process.env.NODE_ENV === "production" };
    cookieStore.set("sessionToken", token, options);
    cookieStore.set("activeCompanyId", String(actors[0].companyId), options);
    cookieStore.delete("activeUserId");
    cookieStore.delete("postPasswordChangePath");
    cookieStore.delete("loginDestination");
    redirect("/verkefni");
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.passwordHash) {
    redirectWithError("invalid");
  }

  if (!user.isActive) {
    redirectWithError("inactive");
  }

  const passwordOk = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!passwordOk) {
    redirectWithError("invalid");
  }

  const token = crypto
    .randomBytes(32)
    .toString("hex");

  const expiresAt = new Date();

  expiresAt.setDate(
    expiresAt.getDate() + 30
  );

  await prisma.session.create({
    data: {
      token,
      userId: user.id,
      expiresAt,
    },
  });

  cookieStore.set("sessionToken", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure:
      process.env.NODE_ENV === "production",
  });

  cookieStore.delete("activeUserId");

  if (next === "/mobile") {
    const singleCompanyId = await getSingleMobileCompanyIdForUser(user);

    if (singleCompanyId) {
      cookieStore.set("activeCompanyId", String(singleCompanyId), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      });
    } else {
      // Ef starfsmaður hefur aðgang að fleiri en einu fyrirtæki
      // velur hann fyrirtæki inni í Mobile.
      cookieStore.delete("activeCompanyId");
    }
  } else {
    // One authorized active company requires no manual selection.
    // Admin accounts have global company access; other users need an active membership.
    const availableCompanyIds =
      user.role === "ADMIN"
        ? (
            await prisma.company.findMany({
              where: { isActive: true },
              select: { id: true },
              take: 2,
            })
          ).map((company) => company.id)
        : (
            await prisma.userCompany.findMany({
              where: {
                userId: user.id,
                isActive: true,
                company: { isActive: true },
              },
              select: { companyId: true },
              take: 2,
            })
          ).map((link) => link.companyId);

    if (availableCompanyIds.length === 1) {
      cookieStore.set("activeCompanyId", String(availableCompanyIds[0]), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      });
    } else {
      cookieStore.delete("activeCompanyId");
    }
  }

  if (user.mustChangePassword) {
    if (next === "/mobile") {
      cookieStore.set("postPasswordChangePath", "/mobile", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      });
    } else {
      cookieStore.delete("postPasswordChangePath");
    }

    cookieStore.delete("loginDestination");
    redirect(next === "/mobile" ? "/skipta-lykilordi?next=mobile" : "/skipta-lykilordi");
  }

  cookieStore.delete("postPasswordChangePath");
  cookieStore.delete("loginDestination");

  if (next === "/mobile") {
    redirect("/mobile");
  }

  redirect("/");
}

export async function logoutUser() {
  const cookieStore = await cookies();

  const sessionToken =
    cookieStore.get("sessionToken")?.value;

  if (sessionToken && previewRlsEnabled()) {
    await prisma.$executeRaw`SELECT public.gloggt_preview_logout(${sessionToken})`;
  } else if (sessionToken) {
    await prisma.session.deleteMany({
      where: {
        token: sessionToken,
      },
    });
  }

  cookieStore.delete("sessionToken");
  cookieStore.delete("activeCompanyId");
  cookieStore.delete("activeUserId");
  cookieStore.delete("loginDestination");

  redirect("/innskraning");
}

export async function logoutMobileUser() {
  const cookieStore = await cookies();

  const sessionToken =
    cookieStore.get("sessionToken")?.value;

  if (sessionToken && previewRlsEnabled()) {
    await prisma.$executeRaw`SELECT public.gloggt_preview_logout(${sessionToken})`;
  } else if (sessionToken) {
    await prisma.session.deleteMany({
      where: {
        token: sessionToken,
      },
    });
  }

  cookieStore.delete("sessionToken");
  cookieStore.delete("activeCompanyId");
  cookieStore.delete("activeUserId");
  cookieStore.delete("postPasswordChangePath");

  // Mobile-uppruninn er geymdur einnig í cookie.
  // Þannig treystum við ekki eingöngu á ?next=/mobile
  // í gegnum allt innskráningarflæðið.
  cookieStore.set("loginDestination", "/mobile", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 15,
  });

  redirect("/innskraning?next=/mobile");
}
