import java.util.*;

class Solution {
    public String solve(int n, int k) {
        List<Integer> digits = new ArrayList<>();
        long fact = 1;
        for (int d = 1; d <= n; d++) { digits.add(d); fact *= d; }
        long rank = k - 1;
        StringBuilder answer = new StringBuilder();
        while (!digits.isEmpty()) {
            fact /= digits.size();
            int pick = (int) (rank / fact);
            rank %= fact;
            answer.append(digits.remove(pick));
        }
        return answer.toString();
    }
}
