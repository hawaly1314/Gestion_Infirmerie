package sn.uidt.infirmerie.service;
import jakarta.jws.WebService;
import jakarta.jws.WebMethod;
import jakarta.jws.WebParam;
@WebService
public class Notification {
	
 @WebMethod
 public String envoyerNotification(
		 
 @WebParam(name = "numeroEtudiant") String numeroEtudiant,
 
 @WebParam(name = "message") String message) {
	 
 return "NOTIFICATION_SIMULEE |" + numeroEtudiant + " " + message;
 }
}
