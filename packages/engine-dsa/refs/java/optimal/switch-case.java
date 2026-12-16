import java.util.*;

class Solution {
    public String solve(int day) {
        String[] names = { "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday" };
        if (day < 1 || day > 7) return "Invalid";
        return names[day - 1];
    }
}
