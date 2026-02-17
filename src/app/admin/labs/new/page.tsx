import { LabForm } from "@/components/admin/lab-form";

export default function NewLabPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Novo Laboratório</h2>
                    <p className="text-muted-foreground">
                        Adicione um novo laboratório parceiro à plataforma.
                    </p>
                </div>
            </div>

            <div className="mt-6">
                <LabForm />
            </div>
        </div>
    );
}
