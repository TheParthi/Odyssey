import java.util.*;

class Solution {
    public String solve(int day) {
        String[] names = { "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday" };
        for (int k = 1; k <= 7; k++) {
            if (k == day) return names[k - 1];
        }
        return "Invalid";
    }
}
