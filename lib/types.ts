export type Member = { id: string; email: string; name: string; is_admin: boolean };
export type House = {
  id: string; slug: string; name: string; host_id: string | null;
  address: string; rules: string; photo_url: string; sort: number;
  scene: "alpine" | "coast"; lat: number; lon: number; webcam_url: string;
};
export type Change = {
  type: "edit" | "cancel"; start_date?: string; end_date?: string;
  guests?: number; mode?: Mode; note?: string; requested_at: string;
};
export type Mode = "visitors_ok" | "alone";
export type Status = "pending" | "approved" | "declined" | "cancelled";
export type Booking = {
  id: string; house_id: string; member_id: string; start_date: string; end_date: string;
  guests: number; mode: Mode; note: string; join_of: string | null; status: Status;
  decline_reason: string; pending_change: Change | null; created_at: string;
};
