import { NextRequest, NextResponse } from "next/server";
import { deleteAccount, updateAccount } from "@/lib/accounts";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: { issuer?: unknown; label?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const issuer = typeof body.issuer === "string" ? body.issuer.trim() : "";
  let label = typeof body.label === "string" ? body.label.trim() : "";
  if (!label && !issuer) {
    return NextResponse.json(
      { error: "Give this account a name." },
      { status: 400 }
    );
  }
  if (!label) label = issuer;

  try {
    const accounts = await updateAccount(id, { issuer, label });
    return NextResponse.json({ accounts });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update account." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const accounts = await deleteAccount(id);
    return NextResponse.json({ accounts });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not delete account." },
      { status: 500 }
    );
  }
}
