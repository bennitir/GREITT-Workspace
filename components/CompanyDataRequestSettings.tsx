import { prisma } from "@/lib/prisma";
import { saveCompanyDataRequestSettings } from "@/app/actions/dataRequestSettingsActions";

type Props = {
  companyId: number;
  canManage: boolean;
  isActive: boolean;
};

export default async function CompanyDataRequestSettings({
  companyId,
  canManage,
  isActive,
}: Props) {
  if (!canManage) return null;

  const [settings, members] = await Promise.all([
    prisma.companyDataRequestSettings.findUnique({
      where: { companyId },
    }),
    prisma.userCompany.findMany({
      where: {
        companyId,
        isActive: true,
        user: { isActive: true },
      },
      include: { user: true },
      orderBy: { userId: "asc" },
    }),
  ]);

  const fields = [
    {
      key: "vatChecklist",
      title: "VSK - reglubundin gagnaskil",
      value: settings?.vatChecklist ?? "",
    },
    {
      key: "payrollChecklist",
      title: "Laun - reglubundin gagnaskil",
      value: settings?.payrollChecklist ?? "",
    },
    {
      key: "annualChecklist",
      title: "Ársuppgjör",
      value: settings?.annualChecklist ?? "",
    },
    {
      key: "otherChecklist",
      title: "Önnur þjónusta og sérstök gagnaskil",
      value: settings?.otherChecklist ?? "",
    },
  ];

  return (
    <section className="mt-8 rounded-lg border p-4">
      <h2 className="text-xl font-semibold">
        Gagnaskil og innköllun
      </h2>

      <p className="mt-1 text-sm text-slate-600">
        Varanlegir gagnalistar fyrirtækisins.
        Skráðu eina gagnategund í hverja línu.
      </p>

      <form
        action={saveCompanyDataRequestSettings}
        className="mt-4 space-y-4"
      >
        <input
          type="hidden"
          name="companyId"
          value={companyId}
        />

        <label className="block">
          <span className="font-semibold">
            Viðtakandi innköllunar
          </span>

          <select
            name="recipientUserId"
            defaultValue={settings?.recipientUserId ?? ""}
            disabled={!isActive}
            className="mt-1 block w-full rounded border p-2"
          >
            <option value="">Ekki valinn</option>

            {members.map((member) => (
              <option
                key={member.userId}
                value={member.userId}
              >
                {member.user.email}
              </option>
            ))}
          </select>
        </label>

        {fields.map((field) => (
          <label key={field.key} className="block">
            <span className="font-semibold">
              {field.title}
            </span>

            <textarea
              name={field.key}
              defaultValue={field.value}
              disabled={!isActive}
              maxLength={20000}
              rows={6}
              className="mt-1 block w-full rounded border p-3"
            />
          </label>
        ))}

        <div className="rounded border bg-slate-50 p-3">
          <strong>Sjálfvirkar áminningar</strong>
          <p className="text-sm text-slate-600">
            Óvirkar þar til sjálfvirk sending er tilbúin.
          </p>
        </div>

        {isActive && (
          <button
            type="submit"
            className="rounded bg-blue-600 px-4 py-2 font-medium text-white"
          >
            Vista gagnaskilastillingar
          </button>
        )}
      </form>
    </section>
  );
}
