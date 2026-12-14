//! El renderer arma su propio SQL y lo manda por IPC, así que solo se aceptan
//! sentencias de datos simples. En cadenas multi-sentencia SQLite prepara solo
//! la primera y descarta el resto, así que "SELECT 1; DROP TABLE ..." no ejecuta el DROP.

const READ: [&str; 2] = ["SELECT", "WITH"];
const WRITE: [&str; 4] = ["INSERT", "UPDATE", "DELETE", "REPLACE"];

/// Salta espacios y comentarios iniciales para que "/* */ ATTACH ..." no esconda el verbo.
fn leading_keyword(sql: &str) -> String {
    let mut s = sql;
    loop {
        let t = s.trim_start();
        if let Some(rest) = t.strip_prefix("--") {
            s = rest.split_once('\n').map_or("", |(_, r)| r);
        } else if let Some(rest) = t.strip_prefix("/*") {
            s = rest.split_once("*/").map_or("", |(_, r)| r);
        } else {
            s = t;
            break;
        }
    }
    s.chars()
        .take_while(|c| c.is_ascii_alphabetic())
        .collect::<String>()
        .to_uppercase()
}

fn assert_in(sql: &str, allowed: &[&[&str]]) -> Result<(), String> {
    let kw = leading_keyword(sql);
    if allowed.iter().any(|set| set.contains(&kw.as_str())) {
        Ok(())
    } else {
        Err(format!("SQL statement not allowed: {}", if kw.is_empty() { "(empty)" } else { &kw }))
    }
}

pub fn assert_read(sql: &str) -> Result<(), String> {
    assert_in(sql, &[&READ])
}

pub fn assert_data(sql: &str) -> Result<(), String> {
    assert_in(sql, &[&READ, &WRITE])
}

pub fn assert_transaction_control(sql: &str) -> Result<(), String> {
    let t = sql.trim().trim_end_matches(';').trim().to_uppercase();
    if matches!(t.as_str(), "BEGIN" | "COMMIT" | "ROLLBACK") {
        Ok(())
    } else {
        Err("Only BEGIN, COMMIT or ROLLBACK can be executed directly".into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn read_allows_select_and_with_only() {
        assert!(assert_read("SELECT 1").is_ok());
        assert!(assert_read("  with x as (select 1) select * from x").is_ok());
        assert!(assert_read("DELETE FROM expense").is_err());
    }

    #[test]
    fn comments_cannot_hide_the_verb() {
        assert!(assert_data("/* x */ ATTACH DATABASE 'a' AS b").is_err());
        assert!(assert_data("-- hi\nDROP TABLE expense").is_err());
        assert!(assert_data("/* x */ -- y\n INSERT INTO t VALUES (1)").is_ok());
    }

    #[test]
    fn exec_only_transaction_control() {
        assert!(assert_transaction_control(" begin ; ").is_ok());
        assert!(assert_transaction_control("COMMIT").is_ok());
        assert!(assert_transaction_control("BEGIN; DROP TABLE x").is_err());
        assert!(assert_transaction_control("CREATE TABLE x(a)").is_err());
    }

    #[test]
    fn empty_sql_is_rejected() {
        assert!(assert_data("").is_err());
        assert!(assert_data("/* only a comment */").is_err());
    }
}
