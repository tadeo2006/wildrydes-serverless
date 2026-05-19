import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({ region: process.env.AWS_REGION });
const docClient = DynamoDBDocumentClient.from(client);

const fleet = [
  { Name: 'Bucephalus', Color: 'Golden', Gender: 'Male' },
  { Name: 'Shadowfax', Color: 'White', Gender: 'Male' },
  { Name: 'Rocinante', Color: 'Yellow', Gender: 'Female' },
];

export const handler = async (event, context) => {
  if (!event.requestContext.authorizer) {
    return errorResponse('Authorization not configured', context.awsRequestId);
  }
  const rideId = crypto.randomUUID();
  const username = event.requestContext.authorizer.claims['cognito:username'];
  const requestBody = JSON.parse(event.body);
  const pickupLocation = requestBody.PickupLocation;
  const unicorn = findUnicorn(pickupLocation);
  try {
    await recordRide(rideId, username, unicorn);
    return {
      statusCode: 201,
      body: JSON.stringify({ RideId: rideId, Unicorn: unicorn, Eta: '30 seconds', Rider: username }),
      headers: { 'Access-Control-Allow-Origin': '*' },
    };
  } catch (err) {
    console.error(err);
    return errorResponse(err.message, context.awsRequestId);
  }
};

function findUnicorn(pickupLocation) {
  return fleet[Math.floor(Math.random() * fleet.length)];
}

async function recordRide(rideId, username, unicorn) {
  await docClient.send(new PutCommand({
    TableName: 'Rides',
    Item: { RideId: rideId, User: username, Unicorn: unicorn, RequestTime: new Date().toISOString() },
  }));
}

function errorResponse(errorMessage, awsRequestId) {
  return {
    statusCode: 500,
    body: JSON.stringify({ Error: errorMessage, Reference: awsRequestId }),
    headers: { 'Access-Control-Allow-Origin': '*' },
  };
}
