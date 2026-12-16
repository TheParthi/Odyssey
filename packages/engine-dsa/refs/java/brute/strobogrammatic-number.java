import java.util.*;

class Solution {
    public boolean solve(String num) {
        Map<Character, Character> turn = new HashMap<>();
        turn.put('0', '0');
        turn.put('1', '1');
        turn.put('6', '9');
        turn.put('8', '8');
        turn.put('9', '6');
        StringBuilder rotated = new StringBuilder();
        for (int k = num.length() - 1; k >= 0; k--) {
            char d = num.charAt(k);
            if (!turn.containsKey(d)) return false;
            rotated.append(turn.get(d));
        }
        return rotated.toString().equals(num);
    }
}
