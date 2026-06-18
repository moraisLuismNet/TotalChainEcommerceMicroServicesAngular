import { ApiResponseUtils } from "src/app/shared/utils/api-response.utils";
import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, map } from "rxjs";
import { environment } from "src/environments/environment";
import { AuthGuard } from "src/app/guards/auth-guard.service";
import { ISubCategory } from "../ecommerce.interface";

@Injectable({
  providedIn: "root",
})
export class SubCategoriesService {
  urlAPI = environment.productsApiUrl;
  constructor(private http: HttpClient, private authGuard: AuthGuard) {}

  getAll(): Observable<ISubCategory[]> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.urlAPI}SubCategories`, { headers })
      .pipe(
        map((response) => {
          return ApiResponseUtils.extractData<ISubCategory>(response);
        })
      );
  }

  add(subCategory: ISubCategory): Observable<ISubCategory> {
    const headers = this.getHeaders();
    return this.http.post<ISubCategory>(`${this.urlAPI}SubCategories`, subCategory, { headers });
  }

  update(subCategory: ISubCategory): Observable<ISubCategory> {
    const headers = this.getHeaders();
    return this.http.put<ISubCategory>(`${this.urlAPI}SubCategories/${subCategory.id}`, subCategory, { headers });
  }

  delete(id: string): Observable<ISubCategory> {
    const headers = this.getHeaders();
    return this.http.delete<ISubCategory>(`${this.urlAPI}SubCategories/${id}`, { headers });
  }

  getByCategoryId(categoryId: string): Observable<ISubCategory[]> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.urlAPI}SubCategories/by-category/${categoryId}`, { headers })
      .pipe(
        map((response) => {
          return ApiResponseUtils.extractData<ISubCategory>(response);
        })
      );
  }

  getById(id: string): Observable<ISubCategory> {
    const headers = this.getHeaders();
    return this.http
      .get<any>(`${this.urlAPI}SubCategories/${id}`, { headers })
      .pipe(
        map((response) => {
          return ApiResponseUtils.extractItem<ISubCategory>(response);
        })
      );
  }

  getHeaders(): HttpHeaders {
    const token = this.authGuard.getToken();
    return new HttpHeaders({
      Authorization: `Bearer ${token}`,
    });
  }
}
