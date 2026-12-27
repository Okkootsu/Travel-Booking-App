"use client";

import { buildFlightCheckoutUrl } from "@/features/flights/search-params";
import {
  BaggageType,
  CabinClass,
  FlightFareType,
  FlightItinerary,
  FlightOffer,
  FlightSearchCriteria,
  ItineraryDirection,
  PassengerType,
  formatDayOffset,
  formatDuration,
  formatUtcDateShort,
  formatUtcTime,
  getFareBadgeClass,
  getMinutesBetween,
} from "@/features/flights/types";
import {
  localizeAirportName,
  localizeCity,
} from "@/features/preferences/catalog";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Luggage,
  Plane,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface FlightOfferCardProps {
  offer: FlightOffer;
  criteria: FlightSearchCriteria;
}

export function FlightOfferCard({ offer, criteria }: FlightOfferCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { locale, t, formatPrice } = usePreferences();

  const fareLabel = (fareType: FlightFareType) => {
    switch (fareType) {
      case FlightFareType.Flex:
        return t("flights.fareFlex");
      case FlightFareType.Standard:
        return t("flights.fareStandard");
      default:
        return t("flights.fareBasic");
    }
  };

  const cabinLabel = (cabin: CabinClass) => {
    switch (cabin) {
      case CabinClass.PremiumEconomy:
        return t("flights.cabinPremium");
      case CabinClass.Business:
        return t("flights.cabinBusiness");
      case CabinClass.First:
        return t("flights.cabinFirst");
      default:
        return t("flights.cabinEconomy");
    }
  };

  const paxLabel = (type: PassengerType, plural = false) => {
    switch (type) {
      case PassengerType.Child:
        return plural ? t("flights.paxChildren") : t("flights.paxChild");
      case PassengerType.Infant:
        return plural ? t("flights.paxInfants") : t("flights.paxInfant");
      default:
        return plural ? t("flights.paxAdults") : t("flights.paxAdult");
    }
  };

  const cancelSummary = () => {
    const f = offer.fareDetails;
    if (!f.isRefundable || f.fareType === FlightFareType.Basic) {
      return t("flights.nonRefundable");
    }
    if (
      f.fareType === FlightFareType.Flex &&
      f.freeCancellationHoursBeforeDeparture != null
    ) {
      return t("flights.cancelFlex", {
        hours: f.freeCancellationHoursBeforeDeparture,
        fee: f.refundPenaltyPercentage,
      });
    }
    return t("flights.cancelStandard", {
      fee: f.refundPenaltyPercentage,
    });
  };

  const cabinBag = offer.baggageAllowances.find(
    (b) => b.type === BaggageType.Cabin,
  );
  const checkedBag = offer.baggageAllowances.find(
    (b) => b.type === BaggageType.Checked,
  );

  const checkoutHref = buildFlightCheckoutUrl(offer, criteria);
  const totalTravelers = criteria.adults + criteria.children + criteria.infants;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white transition-colors hover:border-[#0B3B59]/35">
      <div className="flex flex-col lg:flex-row">
        <div className="flex flex-1 flex-col gap-5 p-5">
          {offer.itineraries.map((itinerary) => (
            <ItineraryRow
              key={itinerary.itineraryOrder}
              itinerary={itinerary}
              showDirection={offer.itineraries.length > 1}
            />
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E8EE] pt-3 text-xs text-[#526074]">
            <div className="flex flex-wrap items-center gap-3">
              {cabinBag && cabinBag.quantity > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-[#0B3B59]" />
                  <span>
                    {t("flights.cabinBag", {
                      qty: cabinBag.quantity,
                      kg: cabinBag.maxWeightKg ?? 8,
                    })}
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Luggage
                  className={`h-3.5 w-3.5 ${
                    checkedBag && checkedBag.quantity > 0
                      ? "text-[#0E7C7B]"
                      : "text-[#526074]/50"
                  }`}
                />
                <span>
                  {checkedBag && checkedBag.quantity > 0
                    ? t("flights.checkedBag", {
                        qty: checkedBag.quantity,
                        kg: checkedBag.maxWeightKg ?? 20,
                      })
                    : t("flights.noCheckedBag")}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className={`h-3.5 w-3.5 ${
                    offer.fareDetails.isRefundable
                      ? "text-[#0E7C7B]"
                      : "text-[#526074]/50"
                  }`}
                />
                <span>
                  {offer.fareDetails.isRefundable
                    ? t("flights.refundable")
                    : t("flights.nonRefundable")}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 font-semibold text-[#0B3B59] hover:underline cursor-pointer"
            >
              <span>
                {expanded ? t("flights.hideDetails") : t("flights.showDetails")}
              </span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-[#E4E8EE] bg-[#F7F8FA]/65 p-5 lg:w-56 lg:flex-col lg:items-end lg:justify-between lg:border-l lg:border-t-0">
          <div className="flex flex-col items-start gap-1.5 lg:items-end">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getFareBadgeClass(
                offer.fareDetails.fareType,
              )}`}
            >
              {t("flights.fareLabel", { fare: fareLabel(offer.fareDetails.fareType) })}
            </span>
            <p className="text-[11px] text-[#526074]">
              {cabinLabel(offer.cabinClass)} • {totalTravelers}{" "}
              {totalTravelers === 1
                ? t("flights.travelerOne")
                : t("flights.travelerMany")}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2.5">
            <div className="text-right">
              <p className="font-display text-xl font-bold text-[#0F172A] tabular-nums">
                {formatPrice(offer.totalPrice)}
              </p>
              <p className="text-[11px] text-[#526074]">
                {t("flights.taxesIncluded")}
              </p>
            </div>
            <Link
              href={checkoutHref}
              className="inline-flex items-center justify-center rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#082D45] whitespace-nowrap"
            >
              {t("flights.selectFlight")}
            </Link>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="voyago-panel-reveal border-t border-[#E4E8EE] bg-[#F7F8FA] p-5 space-y-5">
          <div className="space-y-4">
            {offer.itineraries.map((itinerary) => (
              <div
                key={`detail-${itinerary.itineraryOrder}`}
                className="rounded-xl border border-[#E4E8EE] bg-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#0F172A]">
                  <span>
                    {itinerary.direction === ItineraryDirection.Outbound
                      ? t("flights.outboundItinerary")
                      : t("flights.returnItinerary")}
                  </span>
                  <span className="text-[#526074] tabular-nums">
                    {t("checkout.total")} {formatDuration(itinerary.totalDurationMinutes, locale)} •{" "}
                    {itinerary.stopsCount === 0
                      ? t("flights.direct")
                      : t("flights.stopVia", {
                          count: itinerary.stopsCount,
                          code: itinerary.segments[0].destinationAirportCode,
                        })}
                  </span>
                </div>

                <div className="space-y-3">
                  {itinerary.segments.map((seg, idx) => {
                    const prev = idx > 0 ? itinerary.segments[idx - 1] : null;
                    const layoverMinutes = prev
                      ? getMinutesBetween(prev.arrivalAtUtc, seg.departureAtUtc)
                      : 0;

                    return (
                      <div key={seg.segmentOrder} className="space-y-2.5">
                        {prev && (
                          <div className="rounded-lg bg-[#F7F8FA] border border-[#E4E8EE] px-3 py-1.5 text-[11px] font-medium text-[#526074] tabular-nums">
                            {t("flights.connectionIn", {
                              city: localizeCity(prev.destinationCityName, locale),
                              code: prev.destinationAirportCode,
                              duration: formatDuration(layoverMinutes, locale),
                            })}
                          </div>
                        )}
                        <div className="flex flex-col gap-1.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-[#0F172A] tabular-nums">
                              {formatUtcTime(seg.departureAtUtc)}{" "}
                              {seg.originAirportCode} —{" "}
                              {formatUtcTime(seg.arrivalAtUtc)}{" "}
                              {seg.destinationAirportCode}{" "}
                              <span className="text-[#526074] font-normal">
                                ({formatUtcDateShort(seg.departureAtUtc, locale)} UTC)
                              </span>
                            </p>
                            <p className="text-[#526074]">
                              {localizeAirportName(seg.originAirportName, locale)} →{" "}
                              {localizeAirportName(seg.destinationAirportName, locale)}
                            </p>
                          </div>
                          <div className="text-[#526074] sm:text-right">
                            <p className="font-medium text-[#0F172A]">
                              {seg.marketingAirlineName} • {seg.flightNumber}
                            </p>
                            <p className="tabular-nums">
                              {formatDuration(seg.durationMinutes, locale)}
                              {seg.aircraftType ? ` • ${seg.aircraftType}` : ""}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#E4E8EE] bg-white p-4 space-y-2 text-xs">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                {t("flights.fareConditions")}
              </h3>
              <p className="text-[#0F172A]">{cancelSummary()}</p>
              <p className="flex items-center gap-1.5 text-[#526074]">
                <RefreshCw className="h-3.5 w-3.5" />
                <span>
                  {t("flights.changes")}:{" "}
                  {offer.fareDetails.isChangeable
                    ? t("flights.permitted")
                    : t("flights.notPermitted")}
                  {" • "}
                  {t("flights.seatSelection")}:{" "}
                  {offer.fareDetails.seatSelectionIncluded
                    ? t("flights.included")
                    : t("flights.paidOption")}
                </span>
              </p>
              <div className="border-t border-[#E4E8EE] pt-2 space-y-1 text-[#526074]">
                {offer.baggageAllowances.map((bag) => (
                  <p key={bag.type}>
                    <span className="font-semibold text-[#0F172A]">
                      {bag.type === BaggageType.Cabin
                        ? t("flights.baggageCabin")
                        : t("flights.baggageChecked")}
                    </span>{" "}
                    {bag.type === BaggageType.Cabin
                      ? bag.quantity > 0
                        ? t("flights.cabinBag", {
                            qty: bag.quantity,
                            kg: bag.maxWeightKg ?? 8,
                          })
                        : t("flights.noCheckedBag")
                      : bag.quantity > 0
                        ? t("flights.checkedBag", {
                            qty: bag.quantity,
                            kg: bag.maxWeightKg ?? 20,
                          })
                        : t("flights.noCheckedBag")}
                  </p>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E4E8EE] bg-white p-4 space-y-2 text-xs tabular-nums">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                {t("flights.priceBreakdown")}
              </h3>
              <div className="space-y-1.5">
                {offer.passengerBreakdowns.map((item) => (
                  <div
                    key={item.passengerType}
                    className="flex items-start justify-between gap-3 border-b border-[#E4E8EE]/70 pb-1.5 last:border-0 last:pb-0"
                  >
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        {paxLabel(item.passengerType, item.count > 1)} × {item.count}
                      </p>
                      <p className="text-[11px] text-[#526074]">
                        {t("flights.baseTaxesEach", {
                          base: formatPrice(item.unitBaseFare),
                          taxes: formatPrice(item.unitTaxesAndFees),
                        })}
                      </p>
                    </div>
                    <p className="font-semibold text-[#0F172A]">
                      {formatPrice(item.lineTotal)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t border-[#E4E8EE] pt-2 font-display text-sm font-bold text-[#0F172A]">
                <span>{t("checkout.total")}</span>
                <span>{formatPrice(offer.totalPrice)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

function ItineraryRow({
  itinerary,
  showDirection,
}: {
  itinerary: FlightItinerary;
  showDirection: boolean;
}) {
  const { locale, t } = usePreferences();
  const first = itinerary.segments[0];
  const last = itinerary.segments[itinerary.segments.length - 1];
  const dayOffset = formatDayOffset(first.departureAtUtc, last.arrivalAtUtc);
  const flightNumbers = itinerary.segments.map((s) => s.flightNumber).join(", ");

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
      <div className="flex items-center gap-3 sm:w-44 shrink-0">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B3B59]/8 font-display text-xs font-bold text-[#0B3B59] tabular-nums">
          {first.marketingAirlineCode}
        </span>
        <div className="min-w-0">
          {showDirection && (
            <p className="text-[11px] font-semibold text-[#0E7C7B]">
              {itinerary.direction === ItineraryDirection.Outbound
                ? t("flights.outbound")
                : t("flights.inbound")}
            </p>
          )}
          <p className="truncate text-sm font-semibold text-[#0F172A]">
            {first.marketingAirlineName}
          </p>
          <p className="truncate text-[11px] text-[#526074] tabular-nums">
            {flightNumbers} • {formatUtcDateShort(first.departureAtUtc, locale)}
          </p>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-4">
        <div className="text-left">
          <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums leading-tight">
            {formatUtcTime(first.departureAtUtc)}
          </p>
          <p className="text-xs font-semibold text-[#526074] tabular-nums">
            {first.originAirportCode}
          </p>
        </div>

        <div className="flex flex-col items-center gap-1 px-1">
          <span className="text-[11px] font-medium text-[#526074] tabular-nums">
            {formatDuration(itinerary.totalDurationMinutes, locale)}
          </span>
          <div className="relative flex w-full items-center">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0B3B59]" />
            <span className="h-px flex-1 border-b border-dashed border-[#0B3B59]/40" />
            {itinerary.stopsCount > 0 && (
              <span className="mx-1 h-2 w-2 rounded-full border-2 border-[#0E7C7B] bg-white" />
            )}
            <span className="h-px flex-1 border-b border-dashed border-[#0B3B59]/40" />
            <Plane className="ml-1 h-3 w-3 text-[#0B3B59]" />
          </div>
          <span
            className={`text-[11px] font-semibold ${
              itinerary.stopsCount === 0 ? "text-[#0E7C7B]" : "text-[#526074]"
            }`}
          >
            {itinerary.stopsCount === 0
              ? t("flights.direct")
              : t("flights.stopVia", {
                  count: itinerary.stopsCount,
                  code: first.destinationAirportCode,
                })}
          </span>
        </div>

        <div className="text-right">
          <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums leading-tight">
            {formatUtcTime(last.arrivalAtUtc)}
            {dayOffset && (
              <sup className="ml-0.5 text-[10px] font-bold text-[#0E7C7B]">
                {dayOffset}
              </sup>
            )}
          </p>
          <p className="text-xs font-semibold text-[#526074] tabular-nums">
            {last.destinationAirportCode}
          </p>
        </div>
      </div>
    </div>
  );
}
