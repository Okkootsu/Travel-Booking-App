"use client";

import { adminApi } from "@/features/admin/api";
import {
  adminDangerBtnClass,
  AdminDrawer,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  AdminStatusBadge,
} from "@/features/admin/components/AdminPrimitives";
import { hotelStatusKey, hotelStatusTone } from "@/features/admin/labels";
import {
  AddAdminHotelImagePayload,
  AdminAmenity,
  AdminDestinationListItem,
  AdminHotelDetail,
  AdminRoomType,
  HotelStatus,
  UpsertAdminHotelPayload,
  UpsertAdminRoomTypePayload,
} from "@/features/admin/types";
import { PropertyType } from "@/features/hotels/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { AmenityScope } from "@/types";
import { Loader2, Plus, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

type ManageTab = "details" | "rooms" | "gallery" | "amenities";

const EMPTY_ROOM: UpsertAdminRoomTypePayload = {
  name: "",
  description: "",
  maxAdults: 2,
  maxChildren: 1,
  maxTotalGuests: 2,
  bedConfiguration: "1 King Bed",
  baseNightlyPriceUsd: 120,
  totalRoomCount: 5,
  sizeSqm: 28,
  amenityIds: [],
};

export function AdminHotelManageDrawer({
  hotelId,
  destinations,
  amenities,
  onClose,
  onChanged,
}: {
  hotelId: string | null;
  destinations: AdminDestinationListItem[];
  amenities: AdminAmenity[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t, formatPrice } = usePreferences();
  const [hotel, setHotel] = useState<AdminHotelDetail | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(hotelId));
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<ManageTab>("details");

  const [detailsForm, setDetailsForm] = useState<UpsertAdminHotelPayload | null>(null);
  const [selectedHotelAmenities, setSelectedHotelAmenities] = useState<string[]>([]);

  const [roomFormOpen, setRoomFormOpen] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomForm, setRoomForm] = useState<UpsertAdminRoomTypePayload>(EMPTY_ROOM);

  const [imageForm, setImageForm] = useState<AddAdminHotelImagePayload>({
    url: "",
    altText: "",
    sortOrder: 0,
    isPrimary: false,
    roomTypeId: null,
  });

  const hydrateFromHotel = (data: AdminHotelDetail) => {
    setHotel(data);
    setDetailsForm({
      destinationId: data.destinationId,
      name: data.name,
      slug: data.slug,
      description: data.description,
      propertyType: data.propertyType,
      starRating: data.starRating,
      country: data.country,
      city: data.city,
      district: data.district ?? "",
      street: data.street,
      postalCode: data.postalCode ?? "",
      latitude: data.latitude,
      longitude: data.longitude,
      checkInTime: data.checkInTime,
      checkOutTime: data.checkOutTime,
      amenityIds: data.amenityIds,
    });
    setSelectedHotelAmenities(data.amenityIds);
    setImageForm((prev) => ({ ...prev, sortOrder: data.images.length }));
  };

  useEffect(() => {
    if (!hotelId) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await adminApi.getHotelDetail(hotelId);
        if (!cancelled) {
          hydrateFromHotel(data);
          setActiveTab("details");
          setRoomFormOpen(false);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
          onClose();
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hotelId, t, onClose]);

  const hotelAmenitiesCatalog = amenities.filter(
    (a) => a.scope === AmenityScope.Hotel || a.scope === AmenityScope.Both,
  );
  const roomAmenitiesCatalog = amenities.filter(
    (a) => a.scope === AmenityScope.Room || a.scope === AmenityScope.Both,
  );

  const handleStatusChange = async (target: HotelStatus) => {
    if (!hotel) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.changeHotelStatus(hotel.id, target);
      hydrateFromHotel(updated);
      toast.success(t("admin.hotelStatusToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotel || !detailsForm) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.updateHotel(hotel.id, {
        ...detailsForm,
        district: detailsForm.district?.trim() || null,
        postalCode: detailsForm.postalCode?.trim() || null,
        amenityIds: selectedHotelAmenities,
      });
      hydrateFromHotel(updated);
      toast.success(t("admin.hotelUpdatedToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAmenities = async () => {
    if (!hotel || !detailsForm) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.updateHotel(hotel.id, {
        ...detailsForm,
        district: detailsForm.district?.trim() || null,
        postalCode: detailsForm.postalCode?.trim() || null,
        amenityIds: selectedHotelAmenities,
      });
      hydrateFromHotel(updated);
      toast.success(t("admin.amenitiesSavedToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const openAddRoom = () => {
    setEditingRoomId(null);
    setRoomForm(EMPTY_ROOM);
    setRoomFormOpen(true);
  };

  const openEditRoom = (room: AdminRoomType) => {
    setEditingRoomId(room.id);
    setRoomForm({
      name: room.name,
      description: room.description,
      maxAdults: room.maxAdults,
      maxChildren: room.maxChildren,
      maxTotalGuests: room.maxTotalGuests,
      bedConfiguration: room.bedConfiguration,
      baseNightlyPriceUsd: room.baseNightlyPriceUsd,
      totalRoomCount: room.totalRoomCount,
      sizeSqm: room.sizeSqm ?? null,
      amenityIds: room.amenityIds,
    });
    setRoomFormOpen(true);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotel) return;
    setIsSaving(true);
    try {
      const updated = editingRoomId
        ? await adminApi.updateRoomType(hotel.id, editingRoomId, roomForm)
        : await adminApi.addRoomType(hotel.id, roomForm);
      hydrateFromHotel(updated);
      setRoomFormOpen(false);
      toast.success(t("admin.roomSavedToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleRoomActive = async (room: AdminRoomType) => {
    if (!hotel) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.setRoomTypeActive(hotel.id, room.id, !room.isActive);
      hydrateFromHotel(updated);
      toast.success(t("admin.roomStatusToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!hotel) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.deleteRoomType(hotel.id, roomId);
      hydrateFromHotel(updated);
      toast.success(t("admin.roomDeletedToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotel) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.addHotelImage(hotel.id, {
        ...imageForm,
        roomTypeId: imageForm.roomTypeId || null,
      });
      hydrateFromHotel(updated);
      setImageForm({
        url: "",
        altText: "",
        sortOrder: updated.images.length,
        isPrimary: false,
        roomTypeId: null,
      });
      toast.success(t("admin.imageAddedToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetPrimaryImage = async (imageId: string) => {
    if (!hotel) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.setHotelPrimaryImage(hotel.id, imageId);
      hydrateFromHotel(updated);
      toast.success(t("admin.imagePrimaryToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!hotel) return;
    setIsSaving(true);
    try {
      const updated = await adminApi.deleteHotelImage(hotel.id, imageId);
      hydrateFromHotel(updated);
      toast.success(t("admin.imageDeletedToast"));
      onChanged();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleId = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <AdminDrawer
      open={hotelId !== null}
      onClose={onClose}
      width="xl"
      title={hotel?.name ?? t("common.loading")}
      subtitle={hotel ? `${hotel.destinationName} · ${hotel.slug}` : undefined}
      headerActions={
        hotel && (
          <div className="flex items-center gap-2">
            <AdminStatusBadge
              label={t(hotelStatusKey(hotel.status))}
              tone={hotelStatusTone(hotel.status)}
            />
            {hotel.status === HotelStatus.Active ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleStatusChange(HotelStatus.Inactive)}
                className={adminSecondaryBtnClass + " !py-1 !px-2.5 !text-xs"}
              >
                {t("admin.deactivateHotel")}
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleStatusChange(HotelStatus.Active)}
                className={adminPrimaryBtnClass + " !py-1 !px-2.5 !text-xs"}
              >
                {t("admin.publishHotel")}
              </button>
            )}
          </div>
        )
      }
    >
      {isLoading || !hotel || !detailsForm ? (
        <div className="flex items-center justify-center py-16 text-[#526074]">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex gap-1 border-b border-[#E2E8F0]">
            {(
              [
                ["details", "admin.tabDetails"],
                ["rooms", "admin.tabRooms"],
                ["gallery", "admin.tabGallery"],
                ["amenities", "admin.tabAmenities"],
              ] as const
            ).map(([key, labelKey]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`cursor-pointer border-b-2 px-3.5 py-2 text-sm font-semibold ${
                  activeTab === key
                    ? "border-[#0E7C7B] text-[#0B3B59]"
                    : "border-transparent text-[#526074] hover:text-[#0F172A]"
                }`}
              >
                {t(labelKey)}
                {key === "rooms" ? ` (${hotel.roomTypes.length})` : ""}
                {key === "gallery" ? ` (${hotel.images.length})` : ""}
              </button>
            ))}
          </div>

          {activeTab === "details" && (
            <form onSubmit={handleSaveDetails} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldName")}</label>
                  <input
                    required
                    className={adminInputClass}
                    value={detailsForm.name}
                    onChange={(e) => setDetailsForm((f) => f && { ...f, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldSlug")}</label>
                  <input
                    required
                    className={adminInputClass}
                    value={detailsForm.slug}
                    onChange={(e) => setDetailsForm((f) => f && { ...f, slug: e.target.value })}
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldDestination")}</label>
                  <select
                    required
                    className={adminInputClass}
                    value={detailsForm.destinationId}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, destinationId: e.target.value })
                    }
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.country})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={adminLabelClass}>{t("admin.fieldPropertyType")}</label>
                    <select
                      className={adminInputClass}
                      value={detailsForm.propertyType}
                      onChange={(e) =>
                        setDetailsForm(
                          (f) => f && { ...f, propertyType: Number(e.target.value) as PropertyType },
                        )
                      }
                    >
                      <option value={PropertyType.Hotel}>{t("hotels.typeHotel")}</option>
                      <option value={PropertyType.Resort}>{t("hotels.typeResort")}</option>
                      <option value={PropertyType.Apartment}>{t("hotels.typeApartment")}</option>
                      <option value={PropertyType.Villa}>{t("hotels.typeVilla")}</option>
                      <option value={PropertyType.BoutiqueHotel}>{t("hotels.typeBoutiqueHotel")}</option>
                      <option value={PropertyType.Hostel}>{t("hotels.typeHostel")}</option>
                    </select>
                  </div>
                  <div>
                    <label className={adminLabelClass}>{t("admin.fieldStarRating")}</label>
                    <select
                      className={adminInputClass}
                      value={detailsForm.starRating}
                      onChange={(e) =>
                        setDetailsForm((f) => f && { ...f, starRating: Number(e.target.value) })
                      }
                    >
                      {[1, 2, 3, 4, 5].map((s) => (
                        <option key={s} value={s}>
                          {s} ★
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className={adminLabelClass}>{t("admin.fieldDescription")}</label>
                <textarea
                  required
                  rows={3}
                  className={adminInputClass}
                  value={detailsForm.description}
                  onChange={(e) =>
                    setDetailsForm((f) => f && { ...f, description: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldCountry")}</label>
                  <input
                    required
                    className={adminInputClass}
                    value={detailsForm.country}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, country: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldCity")}</label>
                  <input
                    required
                    className={adminInputClass}
                    value={detailsForm.city}
                    onChange={(e) => setDetailsForm((f) => f && { ...f, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldDistrict")}</label>
                  <input
                    className={adminInputClass}
                    value={detailsForm.district ?? ""}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, district: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className={adminLabelClass}>{t("admin.fieldStreet")}</label>
                  <input
                    required
                    className={adminInputClass}
                    value={detailsForm.street}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, street: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldPostalCode")}</label>
                  <input
                    className={adminInputClass}
                    value={detailsForm.postalCode ?? ""}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, postalCode: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldLat")}</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className={adminInputClass}
                    value={detailsForm.latitude}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, latitude: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldLng")}</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className={adminInputClass}
                    value={detailsForm.longitude}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, longitude: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldCheckIn")}</label>
                  <input
                    required
                    placeholder="14:00"
                    className={adminInputClass}
                    value={detailsForm.checkInTime}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, checkInTime: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={adminLabelClass}>{t("admin.fieldCheckOut")}</label>
                  <input
                    required
                    placeholder="12:00"
                    className={adminInputClass}
                    value={detailsForm.checkOutTime}
                    onChange={(e) =>
                      setDetailsForm((f) => f && { ...f, checkOutTime: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
                <button type="submit" disabled={isSaving} className={adminPrimaryBtnClass}>
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{t("common.saveChanges")}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === "rooms" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button type="button" onClick={openAddRoom} className={adminPrimaryBtnClass}>
                  <Plus className="h-4 w-4" />
                  <span>{t("admin.addRoom")}</span>
                </button>
              </div>

              {roomFormOpen && (
                <form
                  onSubmit={handleSaveRoom}
                  className="space-y-3 rounded-lg border border-[#0B3B59]/25 bg-[#F8FAFC] p-4"
                >
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    {editingRoomId ? t("admin.editRoom") : t("admin.addRoom")}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={adminLabelClass}>{t("admin.fieldName")}</label>
                      <input
                        required
                        className={adminInputClass}
                        value={roomForm.name}
                        onChange={(e) => setRoomForm((f) => ({ ...f, name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>{t("admin.roomBedConfig")}</label>
                      <input
                        required
                        className={adminInputClass}
                        value={roomForm.bedConfiguration}
                        onChange={(e) =>
                          setRoomForm((f) => ({ ...f, bedConfiguration: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className={adminLabelClass}>{t("admin.fieldDescription")}</label>
                    <textarea
                      required
                      rows={2}
                      className={adminInputClass}
                      value={roomForm.description}
                      onChange={(e) =>
                        setRoomForm((f) => ({ ...f, description: e.target.value }))
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div>
                      <label className={adminLabelClass}>{t("admin.roomPriceUsd")}</label>
                      <input
                        required
                        type="number"
                        min={1}
                        step="0.01"
                        className={adminInputClass}
                        value={roomForm.baseNightlyPriceUsd}
                        onChange={(e) =>
                          setRoomForm((f) => ({
                            ...f,
                            baseNightlyPriceUsd: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>{t("admin.roomTotalCount")}</label>
                      <input
                        required
                        type="number"
                        min={1}
                        className={adminInputClass}
                        value={roomForm.totalRoomCount}
                        onChange={(e) =>
                          setRoomForm((f) => ({ ...f, totalRoomCount: Number(e.target.value) }))
                        }
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>{t("admin.roomSizeSqm")}</label>
                      <input
                        type="number"
                        min={1}
                        className={adminInputClass}
                        value={roomForm.sizeSqm ?? ""}
                        onChange={(e) =>
                          setRoomForm((f) => ({
                            ...f,
                            sizeSqm: e.target.value ? Number(e.target.value) : null,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>{t("admin.maxAdults")}</label>
                      <input
                        required
                        type="number"
                        min={1}
                        className={adminInputClass}
                        value={roomForm.maxAdults}
                        onChange={(e) =>
                          setRoomForm((f) => ({ ...f, maxAdults: Number(e.target.value) }))
                        }
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>{t("admin.maxChildren")}</label>
                      <input
                        required
                        type="number"
                        min={0}
                        className={adminInputClass}
                        value={roomForm.maxChildren}
                        onChange={(e) =>
                          setRoomForm((f) => ({ ...f, maxChildren: Number(e.target.value) }))
                        }
                      />
                    </div>
                    <div>
                      <label className={adminLabelClass}>{t("admin.maxTotalGuests")}</label>
                      <input
                        required
                        type="number"
                        min={1}
                        className={adminInputClass}
                        value={roomForm.maxTotalGuests}
                        onChange={(e) =>
                          setRoomForm((f) => ({ ...f, maxTotalGuests: Number(e.target.value) }))
                        }
                      />
                    </div>
                  </div>
                  {roomAmenitiesCatalog.length > 0 && (
                    <div>
                      <p className={adminLabelClass}>{t("admin.tabAmenities")}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {roomAmenitiesCatalog.map((a) => {
                          const checked = (roomForm.amenityIds ?? []).includes(a.id);
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() =>
                                setRoomForm((f) => ({
                                  ...f,
                                  amenityIds: toggleId(f.amenityIds ?? [], a.id),
                                }))
                              }
                              className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium ${
                                checked
                                  ? "border-[#0E7C7B] bg-[#0E7C7B]/12 text-[#0B5F5E]"
                                  : "border-[#E2E8F0] bg-white text-[#526074]"
                              }`}
                            >
                              {a.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setRoomFormOpen(false)}
                      className={adminSecondaryBtnClass}
                    >
                      {t("common.cancel")}
                    </button>
                    <button type="submit" disabled={isSaving} className={adminPrimaryBtnClass}>
                      {t("common.save")}
                    </button>
                  </div>
                </form>
              )}

              {hotel.roomTypes.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#526074]">
                  {t("admin.noRoomsYet")}
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                  {hotel.roomTypes.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-[#0F172A]">
                            {r.name}
                          </span>
                          <AdminStatusBadge
                            label={r.isActive ? t("admin.active") : t("admin.inactive")}
                            tone={r.isActive ? "teal" : "slate"}
                          />
                        </div>
                        <p className="text-[#526074] tabular-nums">
                          {formatPrice({ amount: r.baseNightlyPriceUsd, currency: "USD" })} / night
                          {" · "}
                          {r.totalRoomCount} units · {r.maxAdults}A/{r.maxChildren}C (max{" "}
                          {r.maxTotalGuests}) · {r.bedConfiguration}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleRoomActive(r)}
                          className={adminSecondaryBtnClass + " !py-1 !px-2 !text-xs"}
                        >
                          {r.isActive ? t("admin.inactive") : t("admin.active")}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditRoom(r)}
                          className={adminSecondaryBtnClass + " !py-1 !px-2 !text-xs"}
                        >
                          {t("common.edit")}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRoom(r.id)}
                          aria-label={t("common.delete")}
                          className={adminDangerBtnClass + " !py-1 !px-2"}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === "gallery" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddImage}
                className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={adminLabelClass}>{t("admin.imageUrl")}</label>
                    <input
                      required
                      type="url"
                      className={adminInputClass}
                      value={imageForm.url}
                      onChange={(e) => setImageForm((f) => ({ ...f, url: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={adminLabelClass}>{t("admin.imageAlt")}</label>
                    <input
                      required
                      className={adminInputClass}
                      value={imageForm.altText}
                      onChange={(e) => setImageForm((f) => ({ ...f, altText: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={adminLabelClass}>{t("admin.sortOrder")}</label>
                    <input
                      type="number"
                      min={0}
                      className={adminInputClass}
                      value={imageForm.sortOrder}
                      onChange={(e) =>
                        setImageForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div>
                    <label className={adminLabelClass}>{t("admin.imageScopeRoom")}</label>
                    <select
                      className={adminInputClass}
                      value={imageForm.roomTypeId ?? ""}
                      onChange={(e) =>
                        setImageForm((f) => ({ ...f, roomTypeId: e.target.value || null }))
                      }
                    >
                      <option value="">{t("admin.propertyWide")}</option>
                      {hotel.roomTypes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 pt-5 text-xs font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={imageForm.isPrimary}
                      onChange={(e) =>
                        setImageForm((f) => ({ ...f, isPrimary: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#0E7C7B]"
                    />
                    <span>{t("admin.primaryImage")}</span>
                  </label>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={isSaving} className={adminPrimaryBtnClass}>
                    <Plus className="h-4 w-4" />
                    <span>{t("admin.addImage")}</span>
                  </button>
                </div>
              </form>

              {hotel.images.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#526074]">
                  {t("admin.noImagesYet")}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {hotel.images.map((img) => (
                    <div
                      key={img.id}
                      className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white"
                    >
                      <img
                        src={img.url}
                        alt={img.altText}
                        className="h-36 w-full object-cover bg-[#F1F5F9]"
                      />
                      <div className="flex items-center justify-between gap-2 p-3 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#0F172A]">{img.altText}</p>
                          {img.isPrimary && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E7C7B]">
                              <Star className="h-3 w-3 fill-[#0E7C7B]" />
                              {t("common.primary")}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {!img.isPrimary && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSetPrimaryImage(img.id)}
                              className={adminSecondaryBtnClass + " !py-1 !px-2 !text-xs"}
                            >
                              {t("admin.setPrimary")}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleDeleteImage(img.id)}
                            aria-label={t("common.delete")}
                            className={adminDangerBtnClass + " !py-1 !px-2"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "amenities" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {hotelAmenitiesCatalog.map((a) => {
                  const checked = selectedHotelAmenities.includes(a.id);
                  return (
                    <label
                      key={a.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-sm ${
                        checked
                          ? "border-[#0E7C7B] bg-[#0E7C7B]/8 text-[#0F172A]"
                          : "border-[#E2E8F0] bg-white text-[#526074]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedHotelAmenities((prev) => toggleId(prev, a.id))
                        }
                        className="h-4 w-4 accent-[#0E7C7B]"
                      />
                      <span>{a.name}</span>
                    </label>
                  );
                })}
              </div>
              <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveAmenities}
                  className={adminPrimaryBtnClass}
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{t("admin.saveAmenities")}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminDrawer>
  );
}
