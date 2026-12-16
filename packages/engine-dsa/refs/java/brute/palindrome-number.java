import java.util.*;

class Solution {
    public boolean solve(int n) {
        String text = String.valueOf(n);
        return text.equals(new StringBuilder(text).reverse().toString());
    }
}
