import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { HttpClient } from "@angular/common/http";
import { environment } from "src/environments/environment";
import { ILogin, ILoginResponse } from "../interfaces/login.interface";
import { IRegister } from "../interfaces/register.interface";
import { IApiResponse } from "../interfaces/api-response.interface";

@Injectable({
  providedIn: "root",
})
export class AppService {
  urlAPI: string;

  constructor(private http: HttpClient) {
    this.urlAPI = environment.authApiUrl;
  }

  login(credentials: ILogin): Observable<IApiResponse<ILoginResponse>> {
    return this.http.post<IApiResponse<ILoginResponse>>(
      `${this.urlAPI}auth/login`,
      credentials
    );
  }

  register(user: IRegister) {
    return this.http.post<any>(`${this.urlAPI}auth/register`, user);
  }
}
