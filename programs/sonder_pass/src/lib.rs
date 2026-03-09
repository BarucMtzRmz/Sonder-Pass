use anchor_lang::prelude::*;

declare_id!("H3NzXoXbMLUzv2LgMAPzoMfJB23Hktbedog36p37W56d");

#[program]
pub mod sonder_pass {
    use super::*;

    pub fn initialize_ticket(ctx: Context<InitializeTicket>, event_name: String, price: u64) -> Result<()> {
        let ticket = &mut ctx.accounts.ticket;
        ticket.event_name = event_name;
        ticket.price = price;
        ticket.is_active = true;
        ticket.authority = *ctx.accounts.authority.key;
        
        msg!("Ticket creado para el evento: {}!", ticket.event_name);
        Ok(())
    }

    pub fn utilizar_ticket(ctx: Context<UtilizarTicket>) -> Result<()> {
        let ticket = &mut ctx.accounts.ticket;
        
        if !ticket.is_active {
            return err!(ErrorCode::TicketYaUsado);
        }

        ticket.is_active = false;
        msg!("¡Ticket validado! Bienvenido al evento.");
        Ok(())
    }

    pub fn eliminar_ticket(_ctx: Context<EliminarTicket>) -> Result<()> {
        msg!("¡Ticket eliminado de la blockchain y fondos recuperados!");
        Ok(())
    }

} // <--- AQUÍ TERMINA EL MOD

#[derive(Accounts)]
pub struct InitializeTicket<'info> {
    #[account(init, payer = authority, space = 8 + 32 + 8 + 1 + 32)]
    pub ticket: Account<'info, Ticket>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UtilizarTicket<'info> {
    #[account(mut, has_one = authority)]
    pub ticket: Account<'info, Ticket>,
    pub authority: Signer<'info>,
}

#[account]
pub struct Ticket {
    pub event_name: String,
    pub price: u64,
    pub is_active: bool,
    pub authority: Pubkey,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Este ticket ya ha sido utilizado.")]
    TicketYaUsado,
}

#[derive(Accounts)]
pub struct EliminarTicket<'info> {
    // La magia está en 'close = authority': cierra la cuenta y le manda el dinero al dueño
    #[account(mut, close = authority, has_one = authority)]
    pub ticket: Account<'info, Ticket>,
    #[account(mut)]
    pub authority: Signer<'info>,
}