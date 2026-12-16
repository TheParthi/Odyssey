import java.util.*;

class Solution {
    public String solve(String status) {
        Map<String, String> messages = new HashMap<>();
        messages.put("OK", "Success");
        messages.put("ERROR", "Failure");
        messages.put("PENDING", "Waiting");
        if (messages.containsKey(status)) return messages.get(status);
        return "Unknown";
    }
}
