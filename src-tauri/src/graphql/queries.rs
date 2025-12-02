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


pub const GET_ROLE_BY_INITIAL: &str = r#"
    query($initial: String!) {
      getRoleByInitial(initial: $initial)
    }
"#;

pub const GET_ROLE_BY_NIM: &str = r#"
    query($nim: String!) {
      getRoleByNIM(nim: $nim)
    }
"#;

pub const GET_USER_WITH_ROLE: &str = r#"
    query($role: String!) {
      getUserWithRole(role: $role) {
        bn_number
        name
        major
        initial
        nim
        role
      }
    }
"#;


pub const GET_ALL_ENROLLMENT: &str = r#"
    query {
      getAllEnrollment {
        nim
        subject_code
        class_code
      }
    }
"#;

pub const GET_CLASS_BY_SUBJECT: &str = r#"
    query($subject_code: String!) {
      getEnrollmentClassCodeBySubjectCode(subject_code: $subject_code)
    }
"#;

pub const GET_STUDENTS_BY_CLASS_AND_SUBJECT: &str = r#"
    query($class_code: String!, $subject_code: String!) {
      getStudentsByClassAndSubjectCode(
        class_code: $class_code
        subject_code: $subject_code
      )
    }
"#;

pub const GET_ENROLLMENT_BY_NIM: &str = r#"
    query($nim: String!) {
      getEnrollmentByNIM(nim: $nim) {
        nim
        subject_code
        class_code
      }
    }
"#;

pub const GET_ALL_ROOM: &str = r#"
    query {
      getAllRoom {
        room_number
        campus
        room_capacity
      }
    }
"#;

pub const GET_ROOM_BY_NUMBER: &str = r#"
    query($room_number: String!) {
      getRoomByNumber(room_number: $room_number) {
        room_number
        campus
        room_capacity
      }
    }
"#;

pub const GET_ROOM_BY_CAMPUS: &str = r#"
    query($campus: String!) {
      getRoomByCampus(campus: $campus) {
        room_number
        campus
        room_capacity
      }
    }
"#;

pub const GET_ROOM_BY_CAPACITY: &str = r#"
    query($capacity: Int!) {
      getRoomByCapacity(room_capacity: $capacity) {
        room_number
        campus
        room_capacity
      }
    }
"#;

pub const GET_ALL_SUBJECT: &str = r#"
    query {
      getAllSubject {
        subject_code
        subject_name
      }
    }
"#;

pub const GET_SUBJECT_BY_CODE: &str = r#"
    query($subject_code: String!) {
      getSubjectByCode(subject_code: $subject_code) {
        subject_code
        subject_name
      }
    }
"#;

pub const GET_SUBJECT_BY_NAME: &str = r#"
    query($subject_name: String!) {
      getSubjectByName(subject_name: $subject_name) {
        subject_code
        subject_name
      }
    }
"#;