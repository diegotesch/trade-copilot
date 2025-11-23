import { Component, OnDestroy, OnInit } from "@angular/core";
import { RefresherCustomEvent } from "@ionic/angular";
import { forkJoin, Subscription } from "rxjs";
import { ApiService } from "../core/services/api.service";
import { WsService } from "../core/services/ws.service";
import { Candle, IndicatorBundle, MetricsSnapshot, WsUpdatePayload } from "../core/models";
import { environment } from "../../environments/environment";

type WsState = "connecting" | "connected" | "disconnected" | "error";

@Component({
  selector: "app-home",
  templateUrl: "home.page.html",
  styleUrls: ["home.page.scss"],
  standalone: false,
})
export class HomePage implements OnInit, OnDestroy {
  symbol = environment.defaultSymbol;
  interval = environment.defaultInterval;

  latestCandle?: Candle;
  indicators?: IndicatorBundle;
  metrics?: MetricsSnapshot;
  lastUpdate?: string;

  loadingSnapshot = false;
  wsState: WsState = "disconnected";
  healthStatus = "Desconhecido";
  healthTimestamp?: string;

  private wsSubscription?: Subscription;
  private metricsIntervalId?: number;
  private destroyed = false;

  constructor(
    private api: ApiService,
    private ws: WsService
  ) {}

  ngOnInit(): void {
    this.loadSnapshot();
    this.startMetricsPolling();
    this.connectRealtime();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.wsSubscription?.unsubscribe();
    this.ws.disconnect();
    if (this.metricsIntervalId) {
      clearInterval(this.metricsIntervalId);
    }
  }

  handleRefresh(event: RefresherCustomEvent): void {
    this.loadSnapshot(event);
  }

  get indicatorEntries(): Array<{ label: string; value: string }> {
    if (!this.indicators) return [];
    const entries: Array<{ label: string; value: string }> = [];
    Object.entries(this.indicators).forEach(([key, value]) => {
      if (value && typeof value === "object") {
        const band = value as { middle?: number; upper?: number; lower?: number };
        entries.push({ label: `${key} (sup)`, value: this.formatNumber(band.upper) });
        entries.push({ label: `${key} (mid)`, value: this.formatNumber(band.middle) });
        entries.push({ label: `${key} (inf)`, value: this.formatNumber(band.lower) });
      } else if (typeof value === "number") {
        entries.push({ label: key.toUpperCase(), value: this.formatNumber(value) });
      }
    });
    return entries;
  }

  get wsStatusColor(): string {
    switch (this.wsState) {
      case "connected": return "success";
      case "connecting": return "warning";
      case "error": return "danger";
      default: return "medium";
    }
  }

  private loadSnapshot(event?: RefresherCustomEvent): void {
    this.loadingSnapshot = true;
    forkJoin({
      candle: this.api.getLatestCandle(this.symbol, this.interval),
      health: this.api.pingHealth(),
      metrics: this.api.getMetrics()
    }).subscribe({
      next: ({ candle, health, metrics }) => {
        this.latestCandle = candle;
        this.healthStatus = health.status;
        this.healthTimestamp = health.timestamp;
        this.metrics = metrics;
      },
      error: (err) => {
        console.error("Erro ao carregar snapshot", err);
      },
      complete: () => {
        this.loadingSnapshot = false;
        event?.target.complete();
      }
    });
  }

  private startMetricsPolling(): void {
    this.fetchMetrics();
    this.metricsIntervalId = window.setInterval(() => this.fetchMetrics(), 10000);
  }

  private fetchMetrics(): void {
    this.api.getMetrics().subscribe({
      next: (metrics) => this.metrics = metrics,
      error: (err) => console.warn("Falha ao obter métricas", err)
    });
  }

  private connectRealtime(): void {
    this.wsState = "connecting";
    this.wsSubscription = this.ws.connect(this.symbol, this.interval).subscribe({
      next: (payload) => this.handleRealtimePayload(payload),
      error: () => this.handleWsFailure("error"),
      complete: () => this.handleWsFailure("disconnected")
    });
  }

  private handleRealtimePayload(payload: WsUpdatePayload): void {
    this.wsState = "connected";
    this.lastUpdate = payload.at;
    this.latestCandle = payload.candle;
    this.indicators = payload.indicators;
  }

  private handleWsFailure(state: WsState): void {
    this.wsState = state;
    if (this.destroyed) return;
    setTimeout(() => this.connectRealtime(), 3000);
  }

  private formatNumber(value?: number | null): string {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value.toFixed(2);
    }
    return "—";
  }
}
