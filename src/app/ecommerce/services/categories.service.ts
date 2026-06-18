import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { environment } from "src/environments/environment";
import { AuthGuard } from "src/app/guards/auth-guard.service";
import { ICategory, IApiResponse } from "../ecommerce.interface";
import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";

@Injectable({
  providedIn: "root",
})
export class CategoriesService {
  urlAPI = environment.productsApiUrl;
  constructor(private http: HttpClient, private authGuard: AuthGuard) {}

  getAll(): Observable<ICategory[]> {
    const headers = this.getHeaders();
    return this.http
      .get<IApiResponse<any>>(`${this.urlAPI}Categories`, { headers })
      .pipe(
        map((response: IApiResponse<any>) => {
          return ApiResponseUtils.extractData<ICategory>(response);
        })
      );
  }

  create(category: ICategory): Observable<ICategory> {
    const headers = this.getHeaders();
    return this.http.post<ICategory>(`${this.urlAPI}Categories`, category, { headers });
  }

  update(category: ICategory): Observable<ICategory> {
    const headers = this.getHeaders();
    return this.http.put<ICategory>(`${this.urlAPI}Categories/${category.id}`, category, { headers });
  }

  delete(id: string): Observable<ICategory> {
    const headers = this.getHeaders();
    return this.http.delete<ICategory>(`${this.urlAPI}Categories/${id}`, { headers });
  }

  getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }
}
