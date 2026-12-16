import java.util.*;

class Solution {
    public int solve(int n) {
        String reversed = new StringBuilder(String.valueOf(n)).reverse().toString();
        return (int) Long.parseLong(reversed);
    }
}
