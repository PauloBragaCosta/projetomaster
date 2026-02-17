import { ExamForm } from "@/components/lab/exam-form";
import Link from "next/link";
import { listPatients } from "@/lib/actions/patients";

export default async function NewExamPage({
    params,
    searchParams,
}: {
    params: Promise<{ labSlug: string }>;
    searchParams: Promise<{ patientId?: string }>;
}) {
    const { labSlug } = await params;
    const { patientId } = await searchParams;
    const patients = await listPatients(labSlug);

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Novo Exame</h2>
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Link
                            href={`/${labSlug}/exams`}
                            className="hover:text-foreground transition-colors"
                        >
                            Exames
                        </Link>
                        <span>/</span>
                        <span className="text-foreground">Novo Pedido</span>
                    </div>
                </div>
            </div>

            <ExamForm
                labSlug={labSlug}
                patients={patients}
                initialPatientId={patientId}
            />
        </div>
    );
}
