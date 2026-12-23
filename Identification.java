package sn.uidt.infirmerie.service;

import jakarta.jws.WebService ;
import jakarta.jws.WebParam;
import jakarta.jws.WebMethod;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;	

@WebService
public class Identification {
	
 @WebMethod
 public String rechercherEtudiant(@WebParam(name = "numeroEtudiant") String numeroEtudiant) {	 
 String sql = "SELECT nom, prenom FROM Etudiant "
 + "WHERE numero_etudiant = ?";
 
 try (Connection cn = ConnexionBD.obtenirConnexion();
 PreparedStatement ps = cn.prepareStatement(sql)) {
 ps.setString(1, numeroEtudiant);
 try (ResultSet rs = ps.executeQuery()) {
 if (rs.next()) {
 return  rs.getString("nom") + " "
 + rs.getString("prenom") ;
 }
 return "INTROUVABLE";
 }
 } catch (Exception e) {
 e.printStackTrace();//affiche les détails de l'erreur dans la console Eclipse
 return "ERREUR_BD";
 }
 }
}
