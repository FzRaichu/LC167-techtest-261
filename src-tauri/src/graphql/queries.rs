pub const GET_ALL_USER: &str = r#"
  query {
    getAllUser {
      bn_number
      name
      major
      initial
      nim
      role
    }
  }
"#;


pub const GET_USER_BY_NIM: &str = r#"
  query ($nim: String!) {
    getUserByNIM(nim: $nim) {
      bn_number
      name
      major
      initial
      nim
      role
    }
  }
"#;

pub const GET_PASSWORD_BY_NIM: &str = r#"
  query ($nim: String!) {
    getPasswordByNIM(nim: $nim)
  }
"#;

pub const GET_USER_BY_INITIAL: &str = r#"
  query ($initial: String!) {
    getUserByInitial(initial: $initial) {
      bn_number
      name
      major
      initial
      nim
      role
    }
  }
"#;

pub const GET_PASSWORD_BY_INITIAL: &str = r#"
  query ($initial: String!) {
    getPasswordByInitial(initial: $initial)
  }
"#;