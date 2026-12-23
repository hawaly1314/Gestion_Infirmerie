
package sn.uidt.infirmerie.service;

import jakarta.xml.ws.Endpoint;

public class LancementService {

	public static void main(String[] args) throws Exception {

		Endpoint.publish("http://localhost:8080/identification", new Identification());

		Endpoint.publish("http://localhost:8080/paiement", new Paiement());

		Endpoint.publish("http://localhost:8080/notification", new Notification());

		Endpoint.publish("http://localhost:8080/fil-attente", new FileAttente());

		PasserelleCORS.demarrer();

		System.out.println("Tous les services sont demarres !");
	}
}
