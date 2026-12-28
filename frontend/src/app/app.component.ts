import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  ngOnInit(): void {
    const origin = environment.apiUrl.replace(/\/api\/v1$/, '');
    fetch(`${origin}/api/health`, { keepalive: true }).catch(() => {});
  }
}
