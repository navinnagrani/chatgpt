import { Component, OnDestroy, OnInit } from '@angular/core';
import { ChatgptService, UserDTO } from './services/chatgpt.service';
import { HttpClient } from '@angular/common/http';
import { jwtDecode } from 'jwt-decode';

interface Product {
  id: number;
  name: string;
  price: number;
}

interface CartItem {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {

  view: 'home' | 'products' | 'about' | 'cart' | 'checkout' | 'login' | 'signup' | 'orders' | 'adminOrders' = 'home';

  products: Product[] = [];
  cart: CartItem[] = [];
  orders: any[] = [];

  email = '';
  password = '';
  message = '';

  private messageTimer: any;
  showSignupSuccess = false;
  loggedInEmail: string | null = null;

  // ===== CHAT ASSISTANT STATE =====
  isChatOpen = false;
  chatInput = '';
  chatResponse = '';
  chatLoading = false;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadProducts();
    this.loadCart();

    // Check for logged-in user
    this.loggedInEmail = localStorage.getItem('loggedInEmail');
  }

  // 🔹 Navigation
  navigate(view: any) {
    this.view = view;
    if (view === 'orders') {
      this.loadOrders();
    }
  }

  loadOrders() {
  this.http.get<any[]>('http://localhost:8080/api/orders/my-orders')
    .subscribe(data => this.orders = data);
  }

  cancel(id: number) {
    this.http.put(`http://localhost:8080/api/orders/${id}/cancel`, {})
      .subscribe(() => this.loadOrders());
  }

  reorder(id: number) {
    this.http.post(`http://localhost:8080/api/orders/${id}/reorder`, {})
      .subscribe(() => alert('Order placed again'));
  }

  loadAdminOrders() {
    this.http.get<any[]>('http://localhost:8080/api/orders/admin/all')
      .subscribe(data => this.orders = data);
  }

  // //orders
  // loadOrders() {
  //   if (!this.loggedInEmail) return;

  //   this.http.get<any[]>(`http://localhost:8080/api/orders/my-orders?email=${this.loggedInEmail}`)
  //     .subscribe({
  //     next: (data) => this.orders = data,
  //     error: () => {
  //       this.message = 'Failed to load order history';
  //       setTimeout(() => this.message = '', 3000);
  //     }
  //   });
  // }

  // cancel(id: number) {
  //   this.http.put(`http://localhost:8080/api/orders/${id}/cancel`, {})
  //     .subscribe(() => this.loadOrders());
  // }

  // reorder(id: number) {
  //   this.http.post(`http://localhost:8080/api/orders/${id}/reorder`, {})
  //     .subscribe(() => alert('Order placed again'));
  // }

  // loadAdminOrders() {
  //   this.http.get<any[]>('http://localhost:8080/api/orders/admin/all')
  //     .subscribe(data => this.orders = data);
  // }

  // 🔹 Products
  loadProducts() {
    this.http.get<Product[]>('http://localhost:8080/api/products')
      .subscribe(data => this.products = data);
  }

  // 🔹 Cart
  addToCart(product: Product) {
    const item = this.cart.find(i => i.product.id === product.id);
    item ? item.quantity++ : this.cart.push({ product, quantity: 1 });
    this.saveCart();
  }

  saveCart() {
    localStorage.setItem('cart', JSON.stringify(this.cart));
  }

  loadCart() {
    const data = localStorage.getItem('cart');
    if (data) this.cart = JSON.parse(data);
  }

  cartCount() {
    return this.cart.reduce((sum, i) => sum + i.quantity, 0);
  }

  // 🔹 Checkout
  checkout() {
    const orderRequest = {
      email: this.loggedInEmail,
      cart: this.cart
    };
    this.http.post<any>('http://localhost:8080/api/cart/checkout', orderRequest)
      .subscribe({
        next: (res) => {
          if (res.status === 'SUCCESS') {
            // Clear cart
            this.cart = [];
            localStorage.removeItem('cart');

            // Show success message
            this.message = res.message;
            this.view = 'home';

            // ⏱️ Auto-hide message after 5 seconds
            if (this.messageTimer) {
              clearTimeout(this.messageTimer);
            }

            this.messageTimer = setTimeout(() => {
              this.message = '';
            }, 5000);
          }
        },
        error: () => {
          this.message = 'Order failed. Please try again.';

          // Auto-hide error as well
          if (this.messageTimer) {
            clearTimeout(this.messageTimer);
          }

          this.messageTimer = setTimeout(() => {
            this.message = '';
          }, 5000);
        }
      });
  }

  getCartTotal() {
    return this.cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  }

  // 🔹 Auth
  // login() {
  //   this.http.post<any>('http://localhost:8080/api/auth/login', {
  //     email: this.email,
  //     password: this.password
  //   }).subscribe(res => {
  //     localStorage.setItem('token', res.token);
  //     this.view = 'home';
  //   });
  // }

  // login() {
  //   this.http.post(
  //     'http://localhost:8080/api/auth/login',
  //     {
  //       email: this.email,
  //       password: this.password
  //     },
  //     { responseType: 'text' }
  //   ).subscribe({
  //     next: () => {
  //       // Save login state
  //       this.loggedInEmail = this.email;
  //       localStorage.setItem('loggedInEmail', this.email);

  //       // Clear form
  //       this.email = '';
  //       this.password = '';

  //       // Navigate to Home
  //       this.view = 'home';
  //     },
  //     error: () => {
  //       this.message = 'Invalid email or password';
  //       setTimeout(() => this.message = '', 3000);
  //     }
  //   });
  // }

  login() {
    this.http.post<any>('http://localhost:8080/api/auth/login', {
      email: this.email,
      password: this.password
    }).subscribe({
      next: (res) => {
        // Save token
        localStorage.setItem('token', res.token);

        // Decode email from JWT
        const decoded: any = jwtDecode(res.token);
        this.loggedInEmail = decoded.sub; // JWT subject = email

        // Persist across refresh
        if (this.loggedInEmail) {
          localStorage.setItem('loggedInEmail', this.loggedInEmail);
        }

        // Clear form
        this.email = '';
        this.password = '';

        // Navigate home
        this.view = 'home';
      },
      error: () => {
        this.message = 'Invalid credentials';
      }
    });
  }


  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('loggedInEmail');
    this.loggedInEmail = null;
    this.view = 'home';
  }

  signup() {
    this.http.post<any>('http://localhost:8080/api/auth/signup', {
      email: this.email,
      password: this.password
    }).subscribe(res => {
      if (res.status === 'SUCCESS') {
        this.showSignupSuccess = true;
        this.email = '';
        this.password = '';
        // Hide popup after 3 seconds
        setTimeout(() => {
          this.showSignupSuccess = false;
        }, 3000);
        this.view = 'login';
      }
    });
    

      
  }

  // Toggle chat window
  toggleChat() {
    this.isChatOpen = !this.isChatOpen;
  }

  // Send message to Spring Boot ChatGPT API
  sendChat() {
    if (!this.chatInput.trim()) return;

    this.chatLoading = true;
    this.chatResponse = '';

    this.http.post(
      'http://localhost:8080/api/chat',
      { prompt: this.chatInput },
      { responseType: 'text' }
    ).subscribe({
      next: (res) => {
        this.chatResponse = res;
        this.chatLoading = false;
        this.chatInput = '';
      },
      error: () => {
        this.chatResponse = 'Error contacting chat assistant';
        this.chatLoading = false;
      }
    });
  }

}
