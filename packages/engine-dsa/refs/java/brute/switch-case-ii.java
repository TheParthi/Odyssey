import java.util.*;

class Solution {
    public String solve(String status) {
        if (status.equals("OK")) {
            return "Success";
        } else if (status.equals("ERROR")) {
            return "Failure";
        } else if (status.equals("PENDING")) {
            return "Waiting";
        }
        return "Unknown";
    }
}
