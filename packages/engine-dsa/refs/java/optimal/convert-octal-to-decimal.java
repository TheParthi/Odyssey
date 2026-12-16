import java.util.*;

class Solution {
    public long solve(String N) {
        long value = 0;
        for (int i = 0; i < N.length(); i++) value = value * 8 + (N.charAt(i) - '0');
        return value;
    }
}
