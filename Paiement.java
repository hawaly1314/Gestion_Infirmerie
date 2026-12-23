package sn.uidt.infirmerie.service;
import jakarta.jws.WebService;
import jakarta.jws.WebMethod;
import jakarta.jws.WebParam;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

@WebService
public class Paiement {
 private static final BigDecimal FRAIS = new BigDecimal("50.00");
 
 @WebMethod
 public String effectuerPaiement( @WebParam(name = "numeroEtudiant") String numeroEtudiant) {
 String rechercher = "SELECT e.id_etudiant, c.solde "+ "FROM Etudiant e JOIN Compte_SyGOST c "
		 + "ON e.id_etudiant = c.id_etudiant " + "WHERE e.numero_etudiant = ? FOR UPDATE";
 String debiter = "UPDATE Compte_SyGOST SET solde = solde - ? "
 + "WHERE id_etudiant = ?";
 String inserer = "INSERT INTO Paiement "
 + "(id_etudiant, montant, statut) VALUES (?, ?, ?)";
 
 try (Connection cn = ConnexionBD.obtenirConnexion()) {
 cn.setAutoCommit(false);
 try {
 int idEtudiant;
 BigDecimal solde;
 
 try (PreparedStatement ps = cn.prepareStatement(rechercher)) {
 ps.setString(1, numeroEtudiant);
 
 try (ResultSet rs = ps.executeQuery()) {
 if (!rs.next()) {
 cn.rollback();
 return "INTROUVABLE";
 }
 idEtudiant = rs.getInt("id_etudiant");
 solde = rs.getBigDecimal("solde");
 }
 }
 if (solde.compareTo(FRAIS) < 0) {
	 
 try (PreparedStatement ps = cn.prepareStatement(inserer)) {
 ps.setInt(1, idEtudiant);
 ps.setBigDecimal(2, FRAIS);
 ps.setString(3, "REFUSE");
 ps.executeUpdate();
 }
 cn.commit();
 return "REFUSE|SOLDE_INSUFFISANT";
 }
 try (PreparedStatement ps = cn.prepareStatement(debiter)) {
 ps.setBigDecimal(1, FRAIS);
 ps.setInt(2, idEtudiant);
 ps.executeUpdate();
 }
 int idPaiement;
 
 try (PreparedStatement ps = cn.prepareStatement(
 inserer, PreparedStatement.RETURN_GENERATED_KEYS)) {
 ps.setInt(1, idEtudiant);
 ps.setBigDecimal(2, FRAIS);
 ps.setString(3, "VALIDE");
 ps.executeUpdate();
 
 try (ResultSet keys = ps.getGeneratedKeys()) {
 if (!keys.next()) {
 throw new IllegalStateException(
 "Identifiant du paiement non retourné");
 }
 idPaiement = keys.getInt(1);
 }
 }
 cn.commit();
 return "VALIDE|" + idPaiement + "|50";
 } catch (Exception e) {
 cn.rollback();
 throw e;
 } finally {
 cn.setAutoCommit(true);
 }
 } catch (Exception e) {
 e.printStackTrace(); // Afficher les detaiil de l erreur dans la console 
 return "ERREUR_BD";
 }
 }
}
