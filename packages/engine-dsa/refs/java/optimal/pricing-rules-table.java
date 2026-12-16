class Solution {
    public int solve(Item[] items) {
        int sum = 0;
        for (Item it : items) {
            int full = it.price * it.qty;
            switch (it.rule) {
                case "regular": sum += full; break;
                case "half": sum += full / 2; break;
                case "bogo": sum += it.price * ((it.qty + 1) / 2); break;
                default: sum += it.qty >= 10 ? full * 9 / 10 : full;
            }
        }
        return sum;
    }
}
