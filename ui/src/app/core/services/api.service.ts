import { Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { Candle, MetricsSnapshot } from "../models";
import { environment } from "../../../environments/environment";

@Injectable({
  providedIn: "root"
})
export class ApiService {
  private readonly base = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  getLatestCandle(symbol: string, interval: string): Observable<Candle> {
    return this.http.get<Candle>(`${this.base}/candles/latest/${symbol}/${interval}`);
  }

  getMetrics(): Observable<MetricsSnapshot> {
    return this.http.get<MetricsSnapshot>(`${this.base}/metrics`);
  }

  pingHealth(): Observable<{ status: string; timestamp: string }> {
    return this.http.get<{ status: string; timestamp: string }>(`${this.base}/health`);
  }
}


