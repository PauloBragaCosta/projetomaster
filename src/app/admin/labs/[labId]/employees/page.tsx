import { notFound } from "next/navigation";
import { getLabById } from "@/lib/actions/labs";
import { masterDb, schema } from "@/lib/db/master";
import { eq } from "drizzle-orm";
import { EmployeeList } from "@/components/admin/employee-list";

export default async function LabEmployeesPage({
    params,
}: {
    params: Promise<{ labId: string }>;
}) {
    const { labId } = await params;
    const lab = await getLabById(labId);

    if (!lab) {
        notFound();
    }

    const employees = await masterDb
        .select()
        .from(schema.labUsers)
        .where(eq(schema.labUsers.labId, labId))
        .orderBy(schema.labUsers.invitedAt);

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">
                        Funcionários — {lab.name}
                    </h2>
                    <p className="text-muted-foreground">
                        Gerencie os funcionários deste laboratório
                    </p>
                </div>
            </div>

            <EmployeeList employees={employees} labId={lab.id} labSlug={lab.slug} />
        </div>
    );
}
