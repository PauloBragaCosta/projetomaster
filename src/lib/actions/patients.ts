"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq, desc } from "drizzle-orm";
import { getLabDb, labSchema } from "@/lib/db/lab/connection";
import { masterDb, schema as masterSchema } from "@/lib/db/master";
import { requireLabAccess } from "@/lib/auth/guards";
import { stackServerApp } from "@/lib/stack/server";
import { redirect } from "next/navigation";

// ============================================
// Validation Schemas
// ============================================

const patientSchema = z.object({
    fullName: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
    cpf: z.string().min(11, "CPF inválido").optional().or(z.literal("")),
    dateOfBirth: z.string().optional().or(z.literal("")),
    gender: z.enum(["M", "F", "other"]).optional(),
    phone: z.string().optional().or(z.literal("")),
    email: z.string().email("Email inválido").optional().or(z.literal("")),
    address: z.string().optional().or(z.literal("")),
});

// ============================================
// Helpers
// ============================================

async function getLabBySlug(slug: string) {
    const [lab] = await masterDb
        .select()
        .from(masterSchema.laboratories)
        .where(eq(masterSchema.laboratories.slug, slug))
        .limit(1);
    return lab;
}

// ============================================
// Actions
// ============================================

export async function listPatients(labSlug: string) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);
    const db = await getLabDb(lab.id);

    return db.select().from(labSchema.patients).orderBy(desc(labSchema.patients.createdAt));
}

export async function getPatient(labSlug: string, patientId: string) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);
    const db = await getLabDb(lab.id);

    const [patient] = await db
        .select()
        .from(labSchema.patients)
        .where(eq(labSchema.patients.id, patientId))
        .limit(1);

    return patient;
}

export async function createPatient(labSlug: string, formData: FormData) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);
    const user = await stackServerApp.getUser();

    if (!user) {
        throw new Error("Usuário não autenticado");
    }

    const data = patientSchema.parse({
        fullName: formData.get("fullName")?.toString(),
        cpf: formData.get("cpf")?.toString() || "",
        dateOfBirth: formData.get("dateOfBirth")?.toString() || "",
        gender: formData.get("gender")?.toString() || undefined,
        phone: formData.get("phone")?.toString() || "",
        email: formData.get("email")?.toString() || "",
        address: formData.get("address")?.toString() || "",
    });

    const db = await getLabDb(lab.id);

    await db.insert(labSchema.patients).values({
        fullName: data.fullName,
        cpf: data.cpf || null,
        dateOfBirth: data.dateOfBirth || null,
        gender: data.gender as "M" | "F" | "other" | undefined,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
        createdBy: user.id,
    });

    revalidatePath(`/${labSlug}/patients`);
    // redirect(`/${labSlug}/patients`); // Optional: redirect or let client handle
}

export async function updatePatient(labSlug: string, patientId: string, formData: FormData) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);

    const data = patientSchema.parse({
        fullName: formData.get("fullName")?.toString(),
        cpf: formData.get("cpf")?.toString() || "",
        dateOfBirth: formData.get("dateOfBirth")?.toString() || "",
        gender: formData.get("gender")?.toString() || undefined,
        phone: formData.get("phone")?.toString() || "",
        email: formData.get("email")?.toString() || "",
        address: formData.get("address")?.toString() || "",
    });

    const db = await getLabDb(lab.id);

    await db
        .update(labSchema.patients)
        .set({
            fullName: data.fullName,
            cpf: data.cpf || null,
            dateOfBirth: data.dateOfBirth || null,
            gender: data.gender as "M" | "F" | "other" | undefined,
            phone: data.phone || null,
            email: data.email || null,
            address: data.address || null,
            updatedAt: new Date(),
        })
        .where(eq(labSchema.patients.id, patientId));

    revalidatePath(`/${labSlug}/patients`);
    revalidatePath(`/${labSlug}/patients/${patientId}`);
}

export async function deletePatient(labSlug: string, patientId: string) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id); // Manager/Technician can delete? Maybe restrict to Manager?

    // Check if patient has exams? FK constraint checks usually handle this, but cascade might verify.
    // Drizzle schema definition didn't specify cascade on exams->patient, but SQL might have.
    // If not, this might fail if exams exist.

    const db = await getLabDb(lab.id);
    await db.delete(labSchema.patients).where(eq(labSchema.patients.id, patientId));

    revalidatePath(`/${labSlug}/patients`);
}
