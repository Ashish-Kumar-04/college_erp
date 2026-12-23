"use client";

import React, { useState } from "react";
import { UserPlus, Check, X } from "lucide-react";
import { createStaffAction, reviewLeaveAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "sonner";

interface StaffRow {
  id: string;
  full_name: string | null;
  employee_code: string | null;
  designation: string | null;
  department: string | null;
  is_active: boolean | null;
}

interface LeaveRow {
  id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  staff_id: string | null;
  student_id: string | null;
}

export function StaffClient({ staff, leaves }: { staff: StaffRow[]; leaves: LeaveRow[] }) {
  const [openAdd, setOpenAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    role: "teacher",
    employee_code: "",
    designation: "Educator",
    department: "Academics",
    phone: "",
  });

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createStaffAction(form);
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setOpenAdd(false);
      setForm({
        full_name: "",
        email: "",
        role: "teacher",
        employee_code: "",
        designation: "Educator",
        department: "Academics",
        phone: "",
      });
    } else {
      toast.error(res.message);
    }
  }

  async function handleLeave(id: string, status: "approved" | "rejected") {
    const res = await reviewLeaveAction({ leave_id: id, status });
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Staff Directory ({staff.length})</CardTitle>
            <CardDescription>Salary & govt ID columns are hidden and encrypted at rest</CardDescription>
          </div>
          <Button size="sm" onClick={() => setOpenAdd(true)}>
            <UserPlus className="h-4 w-4" /> Add Staff
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {staff.map((st) => (
              <div
                key={st.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs text-[var(--accent-primary)]">{st.employee_code}</span>
                  <Badge variant={st.is_active ? "success" : "neutral"}>
                    {st.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <p className="font-semibold text-sm">{st.full_name}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {st.designation} • {st.department}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Leave Approvals ({leaves.length})</CardTitle>
            <CardDescription>Approve or decline pending staff & student leave requests</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {leaves.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">No leave requests filed yet.</p>
          ) : (
            <div className="space-y-2.5">
              {leaves.map((lv) => (
                <div
                  key={lv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={lv.status === "approved" ? "success" : lv.status === "rejected" ? "danger" : "warning"}>
                        {lv.status}
                      </Badge>
                      <span className="text-xs font-mono-num">
                        {lv.start_date} → {lv.end_date}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        ({lv.staff_id ? "Staff" : "Student"})
                      </span>
                    </div>
                    <p className="text-sm mt-1">{lv.reason}</p>
                  </div>
                  {lv.status === "pending" && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleLeave(lv.id, "approved")}>
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleLeave(lv.id, "rejected")}>
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Drawer open={openAdd} onOpenChange={setOpenAdd}>
        <DrawerContent>
          <div className="space-y-4">
            <DrawerTitle>Add Staff Member</DrawerTitle>
            <form onSubmit={handleAddStaff} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Full Name</Label>
                  <Input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                </div>
                <div>
                  <Label>Work Email</Label>
                  <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <Label>Role</Label>
                  <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="teacher">Teacher</option>
                    <option value="class_teacher">Class Teacher</option>
                    <option value="admin">Admin</option>
                    <option value="accountant">Accountant</option>
                    <option value="librarian">Librarian</option>
                    <option value="transport_manager">Transport Manager</option>
                    <option value="counsellor">Counsellor</option>
                  </Select>
                </div>
                <div>
                  <Label>Employee Code</Label>
                  <Input required placeholder="TCH-09" value={form.employee_code} onChange={(e) => setForm({ ...form, employee_code: e.target.value })} />
                </div>
                <div>
                  <Label>Designation</Label>
                  <Input required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
                </div>
                <div>
                  <Label>Phone (Encrypted at Rest)</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? "Creating..." : "Create Staff Account"}
              </Button>
            </form>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
