import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService } from '../../services/user.service';
import { Felhasznalo } from '../../models/user.model';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.scss'
})
export class UserListComponent implements OnInit {
  users: Felhasznalo[] = [];

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.userService.getFelhasznalok().subscribe(data => {
      this.users = data;
    });
  }
}