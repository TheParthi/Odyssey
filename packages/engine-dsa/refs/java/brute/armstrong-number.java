import java.util.*;

class Solution {
    public boolean solve(int n) {
        String text = String.valueOf(n);
        long sum = 0;
        for (char ch : text.toCharArray()) {
            long p = 1;
            for (int i = 0; i < text.length(); i++) p *= ch - '0';
            sum += p;
        }
        return sum == n;
    }
}
