package sn.uidt.infirmerie.service;
import jakarta.jws.WebService;
import jakarta.jws.WebMethod;
import jakarta.jws.WebParam;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
@WebService
public class FileAttente {
 @WebMethod
 public String ajouterEtudiant(
 @WebParam(name = "numeroEtudiant") String numeroEtudiant,
 @WebParam(name = "idPaiement") int idPaiement) {
 String verifier = "SELECT e.id_etudiant FROM Etudiant e "
 + "JOIN Paiement p ON p.id_etudiant = e.id_etudiant "
 + "WHERE e.numero_etudiant = ? AND p.id_paiement = ? "
 + "AND p.statut = 'VALIDE'";
 String inserer = "INSERT INTO Liste_Attente "
 + "(id_etudiant, id_paiement) VALUES (?, ?)";
 try (Connection cn = ConnexionBD.obtenirConnexion()) {
 int idEtudiant;
 try (PreparedStatement ps = cn.prepareStatement(verifier)) {
 ps.setString(1, numeroEtudiant);
 ps.setInt(2, idPaiement);
 try (ResultSet rs = ps.executeQuery()) {
 if (!rs.next()) return "PAIEMENT_INVALIDE";
 idEtudiant = rs.getInt("id_etudiant");
 }
 }
 try (PreparedStatement ps = cn.prepareStatement(inserer)) {
 ps.setInt(1, idEtudiant);
 ps.setInt(2, idPaiement);
 ps.executeUpdate();
 }
 return "AJOUTE";
 } catch (Exception e) {
 e.printStackTrace();
 return "ERREUR_BD";
 }
 }
 @WebMethod
 public String consulterFile() {
 String sql = "SELECT la.id_attente, e.numero_etudiant, "
 + "e.nom, e.prenom, la.date_inscription "
 + "FROM Liste_Attente la "
 + "JOIN Etudiant e ON e.id_etudiant = la.id_etudiant "
 + "ORDER BY la.date_inscription, la.id_attente";
 StringBuilder resultat = new StringBuilder();
 try (Connection cn = ConnexionBD.obtenirConnexion();
 PreparedStatement ps = cn.prepareStatement(sql);
 ResultSet rs = ps.executeQuery()) {
 while (rs.next()) {
 if (resultat.length() > 0) resultat.append("\n");
 resultat.append(rs.getInt("id_attente")).append("|")
 .append(rs.getString("numero_etudiant")).append("|")
 .append(rs.getString("nom")).append("|")
 .append(rs.getString("prenom"));
 }
 return resultat.length() == 0 ? "FILE_VIDE" : resultat.toString();
 } catch (Exception e) {
 e.printStackTrace();
 return "ERREUR_BD";
 }
 }
 @WebMethod
 public String appelerSuivant() {
 String select = "SELECT id_attente, e.numero_etudiant, e.nom, e.prenom "
 + "FROM Liste_Attente la JOIN Etudiant e "
 + "ON e.id_etudiant = la.id_etudiant "
 + "ORDER BY la.date_inscription, la.id_attente LIMIT 1";
 String supprimer = "DELETE FROM Liste_Attente WHERE id_attente = ?";
 try (Connection cn = ConnexionBD.obtenirConnexion()) {
 cn.setAutoCommit(false);
 try {
 int idAttente;
 String personne;
 try (PreparedStatement ps = cn.prepareStatement(select);
 ResultSet rs = ps.executeQuery()) {
 if (!rs.next()) {
 cn.rollback();
 return "FILE_VIDE";
 }
 idAttente = rs.getInt("id_attente");
 personne = rs.getString("numero_etudiant") + "|"
 + rs.getString("nom") + "|" + rs.getString("prenom");
 }
 try (PreparedStatement ps = cn.prepareStatement(supprimer)) {
 ps.setInt(1, idAttente);
 ps.executeUpdate();
 }
 cn.commit();
 return "SUIVANT|" + personne;
 } catch (Exception e) {
 cn.rollback();
 throw e;
 } finally {
 cn.setAutoCommit(true);
 }
 } catch (Exception e) {
 e.printStackTrace();
 return "ERREUR_BD";
 }
 }
}
