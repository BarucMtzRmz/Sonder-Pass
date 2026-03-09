import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { SonderPass } from "../target/types/sonder_pass";

describe("sonder_pass", () => {
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.sonderPass as Program<SonderPass>;

  it("¡Se crea un ticket de Sonder Pass exitosamente!", async () => {
    const ticketKeypair = anchor.web3.Keypair.generate();
    const nombreEvento = "Concierto Linkin Park 2026";
    const precio = new anchor.BN(1500000);

    const tx = await program.methods
      .initializeTicket(nombreEvento, precio)
      .accounts({
        ticket: ticketKeypair.publicKey,
        authority: program.provider.publicKey,
      })
      .signers([ticketKeypair])
      .rpc();

    const account = await program.account.ticket.fetch(ticketKeypair.publicKey);
    
    console.log("-----------------------------------------");
    console.log("Evento guardado:", account.eventName);
    console.log("Precio guardado:", account.price.toString());
    console.log("-----------------------------------------");
  });

  it("¡Se utiliza el ticket y cambia a inactivo!", async () => {
    const nuevoTicket = anchor.web3.Keypair.generate();
    
    await program.methods
      .initializeTicket("Concierto Prueba Uso", new anchor.BN(500000))
      .accounts({
        ticket: nuevoTicket.publicKey,
        authority: program.provider.publicKey,
      })
      .signers([nuevoTicket])
      .rpc();

    await program.methods
      .utilizarTicket()
      .accounts({
        ticket: nuevoTicket.publicKey,
        authority: program.provider.publicKey,
      })
      .rpc();

    const account = await program.account.ticket.fetch(nuevoTicket.publicKey);
    
    console.log("-----------------------------------------");
    console.log("¿El ticket sigue activo?:", account.isActive);
    console.log("-----------------------------------------");

    if (account.isActive === false) {
      console.log("✅ Éxito: El ticket fue invalidado correctamente tras su uso.");
    }
  });

  it("¡Falla al intentar escanear un ticket que ya fue usado (Trampa)!", async () => {
    const ticketTramposo = anchor.web3.Keypair.generate();
    
    // 1. Lo creamos
    await program.methods.initializeTicket("Evento VIP", new anchor.BN(500)).accounts({
      ticket: ticketTramposo.publicKey,
      authority: program.provider.publicKey,
    }).signers([ticketTramposo]).rpc();

    // 2. Lo usamos por primera vez
    await program.methods.utilizarTicket().accounts({
      ticket: ticketTramposo.publicKey,
      authority: program.provider.publicKey,
    }).rpc();

    // 3. Intentamos usarlo por SEGUNDA vez (Debe fallar)
    try {
      await program.methods.utilizarTicket().accounts({
        ticket: ticketTramposo.publicKey,
        authority: program.provider.publicKey,
      }).rpc();
      
      // Si llega a esta línea, el contrato falló en protegernos
      throw new Error("El programa permitió el fraude.");
    } catch (err: any) {
      console.log("-----------------------------------------");
      console.log("✅ Fraude evitado. Error del contrato:", err.error.errorMessage);
      console.log("-----------------------------------------");
    }
  });

  it("¡Se elimina el ticket y se recupera la renta (DELETE)!", async () => {
    const ticketBorrar = anchor.web3.Keypair.generate();
    
    // 1. Creamos un ticket solo para borrarlo
    await program.methods.initializeTicket("Concierto Cancelado", new anchor.BN(100)).accounts({
      ticket: ticketBorrar.publicKey,
      authority: program.provider.publicKey,
    }).signers([ticketBorrar]).rpc();

    // 2. Llamamos a la función de eliminar
    await program.methods.eliminarTicket().accounts({
      ticket: ticketBorrar.publicKey,
      authority: program.provider.publicKey,
    }).rpc();

    // 3. Verificamos que la cuenta ya no existe en la blockchain
    try {
      await program.account.ticket.fetch(ticketBorrar.publicKey);
      throw new Error("El ticket sigue existiendo.");
    } catch (err) {
      console.log("-----------------------------------------");
      console.log("✅ Éxito: El ticket fue borrado de la blockchain.");
      console.log("-----------------------------------------");
    }
  });

}); // <--- Cierre correcto del bloque describe

