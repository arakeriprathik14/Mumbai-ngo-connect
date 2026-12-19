import { Link } from 'react-router-dom';

export default function About() {
  return (
    <div className="wrap pg prose">
      <h1>About Mumbai NGO Connect</h1>
      <p className="lead">We make it easy for people in Mumbai to find the right NGO, reach it, and help it with what they already have.</p>

      <h2>Why we built this</h2>
      <p>Mumbai has hundreds of NGOs doing important work, but they are hard to find in one place. A person with a bag of school books may not know which NGO needs them. A small NGO may have no website and no way to be found. This site is a bridge between the two.</p>

      <h2>Our motive</h2>
      <p>Help should not depend on who you happen to know. We want anyone in the city, whether a student, a family or a company, to be able to find a local NGO for a cause they care about, contact it in a minute, and give something useful. We also want small NGOs to get the same visibility as large ones.</p>

      <h2>How it works</h2>
      <h3>For people</h3>
      <p>Browse NGOs by cause, see photos and the location on a map, visit the NGO's own website, and send a message. Every message is saved and emailed to the NGO. Follow an NGO to get an email about its next event. Your dashboard shows every NGO you have contacted.</p>
      <h3>For NGOs</h3>
      <p>Register your NGO, add photos and contact details, post events, and list the items you need. Messages and donation offers reach your email and your dashboard, where you can accept offers and see how many people have viewed and contacted you.</p>
      <h3>Items, not money</h3>
      <p>We only connect people for donations of items such as clothes, stationery, books, toys, blankets and pet supplies. This site never collects money. Items offered are matched to the cause: for example, school supplies go to child welfare NGOs and blankets to animal care and elderly care NGOs.</p>

      <h2>What we record</h2>
      <p>To act as a real bridge we store the accounts of members and NGOs, the messages between them, donation offers, and who followed whom. We also count anonymous page views so we can report how many people visit and how many go on to connect with an NGO. We do not sell any of this data.</p>

      <h2>About the listings</h2>
      <p>NGO details come from public directories and the NGOs themselves. Some entries show only the area, not a full address. Please confirm details with the NGO before visiting or donating. If you run an NGO and something is wrong, register and update it, or contact us.</p>

      <p><Link className="btn" to="/ngos">Browse NGOs</Link> <Link className="btn2" to="/donate">Donate items</Link></p>
    </div>
  );
}
