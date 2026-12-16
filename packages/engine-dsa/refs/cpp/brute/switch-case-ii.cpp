string solve(string& status) {
    if (status == "OK") {
        return "Success";
    } else if (status == "ERROR") {
        return "Failure";
    } else if (status == "PENDING") {
        return "Waiting";
    }
    return "Unknown";
}
