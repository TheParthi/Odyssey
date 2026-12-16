import java.util.*;

class Solution {
    public int solve(Product[] products, int targetId) {
        for (int i = 0; i < products.length; i++) if (products[i].id == targetId) return i;
        return -1;
    }
}
