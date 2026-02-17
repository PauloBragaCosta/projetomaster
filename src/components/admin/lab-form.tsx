"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createLab } from "@/lib/actions/labs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export function LabForm() {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    const [provider, setProvider] = useState<"supabase" | "manual">("manual");

    const handleSubmit = async (formData: FormData) => {
        setError(null);
        startTransition(async () => {
            try {
                // Ensure provider is in formData if managed by select state
                formData.set("provider", provider);
                await createLab(formData);
                router.push("/admin/labs");
                router.refresh();
            } catch (err) {
                setError(err instanceof Error ? err.message : "Erro ao criar laboratório");
            }
        });
    };

    return (
        <form action={handleSubmit}>
            <Card className="max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle>Novo Laboratório</CardTitle>
                    <CardDescription>
                        Preencha os dados abaixo para cadastrar um novo laboratório e provisionar seu banco de dados.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Erro</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Nome do Laboratório *</Label>
                            <Input id="name" name="name" placeholder="Ex: Laboratório Alpha" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="slug">Slug (URL) *</Label>
                            <Input id="slug" name="slug" placeholder="ex: lab-alpha" required />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="provider">Provedor de Banco de Dados *</Label>
                        <Select value={provider} onValueChange={(v: "supabase" | "manual") => setProvider(v)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione o provedor" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="supabase">Supabase (Auto-Provisioning)</SelectItem>
                                <SelectItem value="manual">PostgreSQL Manual</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {provider === "manual" && (
                        <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                            <div className="space-y-2">
                                <Label htmlFor="connectionString">Connection String (PostgreSQL)</Label>
                                <Input
                                    id="connectionString"
                                    name="connectionString"
                                    placeholder="postgresql://user:pass@host:port/db"
                                    required={provider === "manual"}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="poolerUrl">Pooler URL (Opcional)</Label>
                                <Input
                                    id="poolerUrl"
                                    name="poolerUrl"
                                    placeholder="postgresql://user:pass@pooler-host:port/db"
                                />
                            </div>
                        </div>
                    )}

                    {provider === "supabase" && (
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Importante</AlertTitle>
                            <AlertDescription>
                                O projeto será criado automaticamente no Supabase usando o `SUPABASE_ACCESS_TOKEN` configurado nas variáveis de ambiente.
                            </AlertDescription>
                        </Alert>
                    )}

                    <div className="grid grid-cols-2 gap-4 pt-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">E-mail de Contato</Label>
                            <Input id="email" name="email" type="email" placeholder="contato@lab.com" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Telefone</Label>
                            <Input id="phone" name="phone" placeholder="(00) 00000-0000" />
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-between border-t p-6">
                    <Button type="button" variant="outline" onClick={() => router.back()}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={isPending}>
                        {isPending ? "Criando e Provisionando..." : "Criar Laboratório"}
                    </Button>
                </CardFooter>
            </Card>
        </form>
    );
}
