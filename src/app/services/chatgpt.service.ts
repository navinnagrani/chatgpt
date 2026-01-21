import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';


export interface PromptRequest {
  promptRequest: string;
}

export interface UserDTO {
  age: string;
  name: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatgptService {
  private apiUrl = 'http://localhost:8080/api/chat';

  constructor(private http: HttpClient) { }

  sendPrompt(prompt: string): Observable<string> {
    const body: PromptRequest = { promptRequest: prompt };

    return this.http.post(
      this.apiUrl,
      body,
      {
        headers: new HttpHeaders({
          'Content-Type': 'application/json'
        }),
        responseType: 'text'
      }
    );
  }

  getUsers(): Observable<UserDTO[]> {
    const usersUrl = this.apiUrl + '/users';
    return this.http.get<UserDTO[]>(usersUrl);
  }
    
}
