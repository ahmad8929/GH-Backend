const { SellbackRequest, User, Category, Listing } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');
const { getFirstPartySeller } = require('../../utils/firstParty');

const STATUSES = ['pending', 'approved', 'pickup_scheduled', 'collected', 'listed', 'completed', 'rejected', 'cancelled'];

const detailIncludes = [
  { model: User, as: 'requester', attributes: ['id', 'name', 'email', 'phone'] },
  { model: Category, as: 'category', attributes: ['id', 'name'] },
  { model: Listing, as: 'resultListing', attributes: ['id', 'title', 'price', 'status'] },
];

// GET /api/admin/sellback
const getRequests = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { status, kind } = req.query;
    const where = {};
    if (status) where.status = status;
    if (kind) where.kind = kind;
    const { count, rows } = await SellbackRequest.findAndCountAll({
      where, limit, offset, order: [['createdAt', 'DESC']], include: detailIncludes,
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/admin/sellback/:id
const getRequestById = async (req, res) => {
  try {
    const request = await SellbackRequest.findByPk(req.params.id, { include: detailIncludes });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    res.json({ success: true, data: request });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// PATCH /api/admin/sellback/:id  — advance status / schedule pickup / set payout / reject
const updateRequest = async (req, res) => {
  try {
    const request = await SellbackRequest.findByPk(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

    const { status, pickupScheduledAt, adminNote, agreedPrice, payoutStatus, rejectionReason } = req.body;
    const patch = {};

    if (status !== undefined) {
      if (!STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Invalid status' });
      if (status === 'rejected' && !rejectionReason && !request.rejectionReason) {
        return res.status(400).json({ success: false, message: 'rejectionReason is required to reject' });
      }
      patch.status = status;
      if (status === 'collected' && !request.collectedAt) patch.collectedAt = new Date();
    }
    if (pickupScheduledAt !== undefined) patch.pickupScheduledAt = pickupScheduledAt;
    if (adminNote !== undefined) patch.adminNote = adminNote;
    if (rejectionReason !== undefined) patch.rejectionReason = rejectionReason;
    if (agreedPrice !== undefined) {
      patch.agreedPrice = agreedPrice;
      if (request.kind === 'sell' && request.payoutStatus === 'not_applicable') patch.payoutStatus = 'pending';
    }
    if (payoutStatus !== undefined) patch.payoutStatus = payoutStatus;

    await request.update(patch);
    const updated = await SellbackRequest.findByPk(request.id, { include: detailIncludes });
    res.json({ success: true, message: 'Request updated', data: updated });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// POST /api/admin/sellback/:id/list — turn a collected item into first-party inventory
const listRequest = async (req, res) => {
  try {
    const request = await SellbackRequest.findByPk(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.resultListingId) return res.status(409).json({ success: false, message: 'This request has already been listed' });
    if (request.status !== 'collected') {
      return res.status(409).json({ success: false, message: "Item must be marked 'collected' before it can be listed" });
    }

    const price = req.body.price ?? request.agreedPrice ?? request.expectedPrice;
    if (price === undefined || price === null || price === '') {
      return res.status(400).json({ success: false, message: 'A selling price is required to list the item' });
    }

    const sellerId = await getFirstPartySeller();
    const listing = await Listing.create({
      sellerId,
      title: request.title,
      description: request.description,
      price,
      condition: request.condition,
      listingType: 'sale',
      categoryId: request.categoryId,
      images: request.images,
      status: 'approved',
      adminNote: `Created from sellback request ${request.id} (${request.kind})`,
    });

    await request.update({ resultListingId: listing.id, status: 'listed' });
    const updated = await SellbackRequest.findByPk(request.id, { include: detailIncludes });
    res.status(201).json({ success: true, message: 'Listed as first-party inventory', data: { request: updated, listing } });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

module.exports = { getRequests, getRequestById, updateRequest, listRequest };
