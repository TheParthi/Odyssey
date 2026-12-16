import java.util.*;

class Solution {
    public int solve(Product[] products, int targetId) {
        List<Integer> matches = new ArrayList<>();
        for (int i = 0; i < products.length; i++) {
            if (products[i].id == targetId) matches.add(i);
        }
        if (matches.isEmpty()) return -1;
        return matches.get(0);
    }
}
