import java.util.*;

class Solution {
    public long solve(String N) {
        long value = 0;
        int L = N.length();
        for (int i = 0; i < L; i++) {
            long digit = N.charAt(i) - '0';
            long place = 1;
            for (int k = 0; k < L - 1 - i; k++) place *= 8;
            value += digit * place;
        }
        return value;
    }
}
