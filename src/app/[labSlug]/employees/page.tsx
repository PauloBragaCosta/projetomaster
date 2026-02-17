import { redirect } from "next/navigation";
import { requireLabManager } from "@/lib/auth/guards";
import { getLabBySlug } from "@/lib/actions/labs";
import { masterDb, schema } from "@/lib/db/master";
import { eq } from "drizzle-orm";
import { EmployeeList } from "@/components/admin/employee-list";

export default async function LabEmployeesPage({
    params,
}: {
    params: Promise<{ labSlug: string }>;
}) {
    const { labSlug } = await params;

    // Only lab_manager or platform_owner can manage employees
    await requireLabManager(labSlug);

    const lab = await getLabBySlug(labSlug);
    if (!lab) redirect("/forbidden");

    const employees = await masterDb
        .select()
        .from(schema.labUsers)
        .where(eq(schema.labUsers.labId, lab.id))
        .orderBy(schema.labUsers.invitedAt);

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Funcionários</h2>
                    <p className="text-muted-foreground">
                        Gerencie os funcionários do laboratório
                    </p>
                </div>
            </div>

            <EmployeeList employees={employees} labId={lab.id} labSlug={labSlug} />
        </div>
    );
}
