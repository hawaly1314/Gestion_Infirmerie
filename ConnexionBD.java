package sn.uidt.infirmerie.service;
import java.sql.Connection; //represente une connection active entre notre programme java et la base de donnée
import java.sql.DriverManager;
import java.sql.SQLException;

public final class ConnexionBD {
 private static final String URL =  //final : valeur ne pouvant pas modifier apres son initialisation
 "jdbc:mysql://localhost:3306/gestion_infirmerie" // L' adresse qui permet a java 
 + "?useSSL=false&serverTimezone=Africa/Dakar";   //de localiser la bd   afri/dakar  fusio horaire utiliser pour la cconnection
 
 private static final String UTILISATEUR = "root";
 private static final String MOT_DE_PASSE = "";
 private ConnexionBD() {
 // Empêche de créer un objet ConnexionBD.
 }
 public static Connection obtenirConnexion() throws SQLException {
 return DriverManager.getConnection(URL, UTILISATEUR, MOT_DE_PASSE);//demande a java detablir une connection avec la bd en utilisant l addresse de la db nom d utilisateur et mot de passe
 }
}
