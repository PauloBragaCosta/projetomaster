"use client";

import { useUser } from "@stackframe/stack";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
// import { toast } from "sonner";

export default function AccountPage() {
    const user = useUser();
    const [displayName, setDisplayName] = useState("");
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (user) {
            setDisplayName(user.displayName || "");
        }
    }, [user]);

    if (!user) return null;

    const handleUpdate = async () => {
        setIsUpdating(true);
        try {
            await user.update({ displayName });
            // toast.success("Nome atualizado com sucesso!");
        } catch (error) {
            console.error(error);
            // toast.error("Erro ao atualizar nome.");
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Minha Conta</h2>
                    <p className="text-muted-foreground">
                        Gerencie suas informações pessoais
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Perfil</CardTitle>
                    <CardDescription>
                        Informações básicas do seu perfil de usuário.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="displayName">Nome</Label>
                        <div className="flex gap-2">
                            <Input
                                id="displayName"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                            />
                            <Button onClick={handleUpdate} disabled={isUpdating}>
                                {isUpdating ? "Salvando..." : "Salvar"}
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            value={user.primaryEmail || ""}
                            disabled
                            className="opacity-50"
                        />
                        <p className="text-sm text-muted-foreground">
                            O email não pode ser alterado por aqui. Use as configurações da
                            conta do Stack-Auth.
                        </p>
                    </div>
                </CardContent>
                <CardFooter>
                    <Button variant="outline" asChild>
                        <a href="/handler/account-settings">
                            Configurações Avançadas (Stack-Auth)
                        </a>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
