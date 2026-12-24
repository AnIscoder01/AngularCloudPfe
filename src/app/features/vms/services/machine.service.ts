import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { Machine } from '../../../shared/models/machine.model';

@Injectable({ providedIn: 'root' })
export class MachineService {

  private API_SERVER = '';

  constructor(private http: HttpClient) {}

  private handleError(error: HttpErrorResponse) {
    const msg = error.error instanceof ErrorEvent
      ? error.error.message
      : `Error ${error.status}: ${error.message}`;
    return throwError(() => msg);
  }

  getAllMachines(): Observable<Machine[]> {
    return this.http.get<Machine[]>(this.API_SERVER + '/api/machines')
      .pipe(catchError(this.handleError));
  }

  getMachinesNumber(): Observable<number> {
    return this.http.get<number>(this.API_SERVER + '/api/nbrmachines')
      .pipe(catchError(this.handleError));
  }

  getMachineById(id: string): Observable<Machine> {
    return this.http.get<Machine>(this.API_SERVER + '/api/machines/' + id)
      .pipe(catchError(this.handleError));
  }

  getMyMachines(): Observable<Machine[]> {
    return this.http.get<Machine[]>(this.API_SERVER + '/api/machines/my')
      .pipe(catchError(this.handleError));
  }

  addMachine(machine: Machine): Observable<any> {
    return this.http.post(this.API_SERVER + '/api/machines', machine)
      .pipe(catchError(this.handleError));
  }

  deleteMachine(id: string): Observable<any> {
    return this.http.delete(this.API_SERVER + '/api/machines/' + id)
      .pipe(catchError(this.handleError));
  }
}
