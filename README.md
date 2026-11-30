# C - Store POS
Local system for managing inventory, sales, points of sale, customers, suppliers and statistics

## Key features:
- Point of sale with shopping cart, barcode support, discounts and various payment methods
- Inventory management by unit or weight, with low-stock alerts, tracking of stock movements and batch-based entries
- Cash register management, including shifts, customer credit tracking (tab), supplier management, promotions and expiry tracking
- User roles: admin, manager and employee
- Statistics, settings, dark mode and an SQLite database backup

## Technologies:
- React 18, Vite 5, Chart.js and React Toastify
- Node.js, Express 4 and SQLite
- Security: scrypt and sessionStorage

## Requirements:
- Node.js  
- npm  
Installation of MySQL/PostgreSQL is not required  

## Instalation
git clone https://github.com/Patri358/Sistema-de-gestion.git  
cd SistemaAlmacen    
npm run install:all  

## Usage during development:
npm run dev   
Client: http://localhost:5173  
API: http://localhost:4000  

## First access:
Initial username: Admin  
Initial password: 123456789  
Note that this must be changed via the 'Employees' section  

## Roles and permissions:
Admin: Full access  
Manager: configurable permissions  
Employee: Point of Sale, low stock, customers, cash register, expiry dates and settings  

## Security and data:
Passwords are hashed using scrypt  
Tokens are signed with HMAC-SHA256  
- Sessions are stored in 'sessionStorage' (not persistent; cleared upon closing)  
- Periodic backups are recommended and accessible via Settings
