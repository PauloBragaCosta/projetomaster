import { PatientForm } from "@/components/lab/patient-form";
import Link from "next/link";

export default async function NewPatientPage({
    params,
}: {
    params: Promise<{ labSlug: string }>;
}) {
    const { labSlug } = await params;

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Novo Paciente</h2>
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Link
                            href={`/${labSlug}/patients`}
                            className="hover:text-foreground transition-colors"
                        >
                            Pacientes
                        </Link>
                        <span>/</span>
                        <span className="text-foreground">Novo</span>
                    </div>
                </div>
            </div>

            <PatientForm labSlug={labSlug} />
        </div>
    );
}
