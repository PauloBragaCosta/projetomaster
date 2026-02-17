import { NextRequest, NextResponse } from "next/server";
import { stackServerApp } from "@/lib/stack/server";
import { ServerMetadata } from "@/lib/auth/roles";
import { redirect } from "next/navigation";

/**
 * Temporary route to promote a user to Platform Owner.
 * Usage: 
 *   /api/setup-admin?userId=... (Preferred)
 *   /api/setup-admin?email=... (Fallback)
 */
export async function GET(request: NextRequest) {
    // Only allow in development or with a secret key
    if (process.env.NODE_ENV !== "development" && !process.env.SETUP_ADMIN_SECRET) {
        return NextResponse.json({ error: "Forbidden in production" }, { status: 403 });
    }

    const { searchParams } = request.nextUrl;
    const userId = searchParams.get("userId");
    const email = searchParams.get("email");

    if (!userId && !email) {
        return NextResponse.json({
            error: "userId or email parameter required",
            usage: "/api/setup-admin?userId=... OR /api/setup-admin?email=..."
        }, { status: 400 });
    }

    try {
        let user;

        if (userId) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            user = await (stackServerApp as any).getUser(userId);
        } else {
            // Fallback to email lookup if only email provided
            const users = await stackServerApp.listUsers();
            // Handle both array return and object return formats
            const userList = Array.isArray(users) ? users : (users as any).items || (users as any).data || [];
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            user = userList.find((u: any) => u.primaryEmail === email);
        }

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        const serverMeta: ServerMetadata = {
            role: "platform_owner",
            labs: [],
        };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (user as any).update({
            serverMetadata: serverMeta,
        });

        return NextResponse.json({
            success: true,
            message: `User ${user.id} (${user.primaryEmail}) promoted to platform_owner`,
            nextSteps: "Go to /admin to access the dashboard"
        });

    } catch (error) {
        return NextResponse.json({
            error: error instanceof Error ? error.message : "Unknown error"
        }, { status: 500 });
    }
}
