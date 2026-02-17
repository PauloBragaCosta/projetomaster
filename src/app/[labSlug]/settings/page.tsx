import { redirect } from "next/navigation";
import { requireLabManager } from "@/lib/auth/guards";
import { getLabBySlug, updateLab } from "@/lib/actions/labs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export default async function LabSettingsPage({
    params,
}: {
    params: Promise<{ labSlug: string }>;
}) {
    const { labSlug } = await params;

    // Only lab_manager or platform_owner can access settings
    await requireLabManager(labSlug);

    const lab = await getLabBySlug(labSlug);
    if (!lab) redirect("/forbidden");

    async function handleUpdate(formData: FormData) {
        "use server";
        await updateLab(lab!.id, formData);
    }

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Configurações</h2>
                    <p className="text-muted-foreground">
                        Gerencie as informações do laboratório
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Dados cadastrais</CardTitle>
                    <CardDescription>
                        Atualize os dados de contato e identificação do laboratório.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form action={handleUpdate} className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="name">Nome</Label>
                                <Input
                                    id="name"
                                    name="name"
                                    defaultValue={lab.name}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    defaultValue={lab.email || ""}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Telefone</Label>
                                <Input
                                    id="phone"
                                    name="phone"
                                    defaultValue={lab.phone || ""}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="cnpj">CNPJ</Label>
                                <Input
                                    id="cnpj"
                                    name="cnpj"
                                    defaultValue={lab.cnpj || ""}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="address">Endereço</Label>
                            <Input
                                id="address"
                                name="address"
                                defaultValue={lab.address || ""}
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit">Salvar Alterações</Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
