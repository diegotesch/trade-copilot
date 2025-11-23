import { Injectable, NgZone } from "@angular/core";
import { Observable, Subject } from "rxjs";
import { environment } from "../../../environments/environment";
import { WsUpdatePayload } from "../models";

@Injectable({
  providedIn: "root"
})
export class WsService {
  private socket?: WebSocket;
  private subject?: Subject<WsUpdatePayload>;

  constructor(private zone: NgZone) {}

  connect(symbol: string, interval: string): Observable<WsUpdatePayload> {
    this.disconnect();
    this.subject = new Subject<WsUpdatePayload>();

    this.socket = new WebSocket(environment.wsUrl);

    this.socket.onopen = () => {
      this.socket?.send(JSON.stringify({
        type: "subscribe",
        symbol,
        interval
      }));
    };

    this.socket.onmessage = (event) => {
      this.zone.run(() => {
        try {
          const payload = JSON.parse(event.data) as WsUpdatePayload;
          if (payload.type === "update") {
            this.subject?.next(payload);
          }
        } catch (err) {
          console.warn("WS message inválida", err);
        }
      });
    };

    this.socket.onerror = () => {
      this.zone.run(() => {
        this.subject?.error("Falha no WebSocket");
      });
    };

    this.socket.onclose = () => {
      this.zone.run(() => {
        this.subject?.complete();
      });
    };

    return this.subject.asObservable();
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = undefined;
    }
    if (this.subject) {
      this.subject.complete();
      this.subject = undefined;
    }
  }
}


